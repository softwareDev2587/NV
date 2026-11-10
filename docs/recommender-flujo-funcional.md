# Documento funcional — Recomendador de productos a partir de la carta (recommender)

El comercial fotografía la carta de un restaurante, la IA propone los productos del catálogo que encajan con sus platos y otros complementarios, y los seleccionados se precargan como líneas en `/budgets/new`.

> Todo se hace en el frontal, sin cambios en el backend. La IA corre en server routes de Nuxt (`server/api/ai/*`). Si este documento y `budgets-endpoints.md` discrepan en el contrato de `GET /budgets/catalog`, manda `budgets-endpoints.md`.

## 1. Propósito y flujo

Ruta `/recommender` (roles `admin` y `commercial`; entrada «Recomendador» en el menú lateral, tras «Presupuestos»). Pensada para móvil y tablet: una columna, botones grandes y barra de acción fija abajo.

1. **Fotos.** «Hacer foto» (cámara) y «Elegir de la galería». Máximo 6. Cada foto se redimensiona en el navegador a 1600 px en el lado mayor y se pasa a JPEG con calidad 0,8; si pesa más de 500 KB se repite con calidad 0,6 y, si aún pesa más, a 1280 px.
2. **Análisis**, en dos peticiones que orquesta `useMenuRecommender`:
   1. `POST /api/ai/menu-extract` («Leyendo la carta…»): lee las fotos y elige hasta 6 familias del catálogo.
   2. `POST /api/ai/menu-match` («Buscando productos…»): casa los platos con los productos de esas familias.
3. **Resultado.** Cabecera con la cocina y el nº de platos, bloque plegable «Platos detectados», «Para su carta» (directos, marcados) y «Recomendados» (sugeridos, desmarcados). Sin precios.
4. **Crear presupuesto (n).** Guarda los marcados en la precarga y navega a `/budgets/new?from=recommender`.

Estados vacíos: «No se ha reconocido ninguna carta» (conserva las fotos), «No hemos encontrado productos del catálogo para esta carta» y un error con «Reintentar» que repite el análisis con las mismas fotos.

## 2. Reglas de negocio

| Id     | Regla                                                                                                                                                                                                                                       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-R01 | Máximo 6 fotos, 6 familias, 40 productos directos, 15 sugeridos y 5.000 candidatos enviados al modelo.                                                                                                                                      |
| RN-R02 | Los directos salen marcados y los sugeridos desmarcados.                                                                                                                                                                                    |
| RN-R03 | Un producto aparece una sola vez: si es directo, no se repite en sugeridos.                                                                                                                                                                 |
| RN-R04 | Solo se devuelven productos que el backend envió como candidatos. El servidor descarta los IDs que no están entre ellos.                                                                                                                    |
| RN-R05 | Sin persistencia: ni las fotos ni el resultado se guardan. Lo que perdura es el presupuesto.                                                                                                                                                |
| RN-R06 | La precarga añade cada producto a **tarifa**, como el `+` del catálogo. El backend revalida el precio mínimo al guardar.                                                                                                                    |
| RN-R07 | Acceso validado por el backend: cada ruta pide datos al backend con el token de la sesión antes de llamar al modelo. Si responde `401` o `403`, no se gasta IA.                                                                             |
| RN-R08 | Las fotos se envían a un proveedor de IA: OpenRouter y el proveedor final del modelo (`deepseek/deepseek-v4.1-flash`). No se guardan en Nuxt ni en el backend. Antes de producción hay que revisar la política de datos del modelo elegido. |

## 3. Precarga del presupuesto

`useBudgetPreload` (módulo `budgets`) guarda una lista de `BudgetCatalogProduct` en `useState('budget-preload')` respaldado en `sessionStorage` (`nv:budget-preload:v1`).

- `new.vue`, con `from=recommender`, la consume **una sola vez**: añade las líneas, la vacía, quita el parámetro de la URL y muestra el toast «n productos añadidos desde el recomendador».
- Si se recarga antes de consumirla, se recupera de `sessionStorage`. Sin `from=recommender` se ignora.
- Al leer de `sessionStorage` se valida con zod; si no encaja, se descarta entera sin errores.
- `useAuth.logout` la vacía antes de llamar a `POST /api/auth/logout`.

## 4. Contratos de los server routes

Las dos rutas usan OpenRouter (`NUXT_OPENROUTER_API_KEY`) con los modelos `MENU_EXTRACT_MODEL` y `MENU_MATCH_MODEL` de `server/ai/model.ts` (hoy `deepseek/deepseek-v4.1-flash`, que lee las fotos). Se llaman con `reasoning: { effort: 'none' }` y `maxOutputTokens` de 16384: con razonamiento activo el modelo agota la salida y falla de forma intermitente. `review-analyzer` sigue en Google.

Ambos exigen sesión (`requireUserSession`): sin sesión `401`. Los errores llevan un mensaje fijo; nunca se reenvía el error del proveedor ni del backend.

Renovación del token (SPEC 19): `recommenderRepository` llama a las rutas con `$fetch`, no con `$api`. Ante un `401` pide `$refreshAccessToken` (la misma renovación única del plugin `api.ts`) y reintenta **una vez**. Si la renovación falla, borra la sesión, va a `/login` y el composable muestra «La sesión ha caducado». No se renueva dentro de `backendFetch`: competiría con la renovación del cliente.

Límites (`nuxt-security`, en `nuxt.config.ts`): 10 peticiones por minuto, IP y ruta (cada ruta tiene su contador, así que caben 10 análisis por minuto) y tamaño de cuerpo de 4,5 MB en `menu-extract` y 256 KB en `menu-match`. Al pasar el límite de peticiones la respuesta es `429`; al pasar el de tamaño, `413`.

### 4.1 `POST /api/ai/menu-extract`

```ts
// Entrada
type AnalyzeMenuCommand = { images: { mediaType: 'image/jpeg'; data: string }[] } // base64 sin prefijo, 1..6

// Salida
type MenuAnalysisDto = {
  isMenu: boolean
  cuisine: string // '' si no se identifica
  sections: { name: string; dishes: { name: string; ingredients: string[] }[] }[]
  categoryIds: string[] // ⊂ familias del backend, máx. 6, por relevancia
}
```

| Status | Cuándo                                                                                                                              |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `400`  | 0 o más de 6 imágenes; una imagen que no empieza por los bytes JPEG `FF D8 FF`; más de 600 KB decodificada; más de 3 MB entre todas |
| `401`  | Sin sesión, o el backend no acepta el token                                                                                         |
| `403`  | El backend no permite el rol (`GET /budgets/catalog/categories` exige `admin` o `commercial`)                                       |
| `413`  | El cuerpo pasa de 4,5 MB                                                                                                            |
| `429`  | Más de 10 peticiones en un minuto desde la misma IP                                                                                 |
| `502`  | Falla el modelo o el backend con otro error                                                                                         |

Pasos: valida la entrada, pide las familias al backend, llama al modelo (`maxOutputTokens` y 60 s de tiempo máximo) y sanea la salida (solo familias que existen, sin duplicados, máx. 6; máx. 200 platos en total).

### 4.2 `POST /api/ai/menu-match`

```ts
// Entrada
type MatchMenuCommand = {
  cuisine: string
  dishes: { name: string; section: string; ingredients: string[] }[]
  categoryIds: string[] // 1..6 UUID
}

// Salida
type MenuMatchDto = {
  direct: { product: BudgetCatalogProductDto; dishes: string[] }[] // máx. 40, por relevancia
  suggested: { product: BudgetCatalogProductDto; reason: string }[] // máx. 15, sin repetir directos
}
```

| Status | Cuándo                                                                                                                                    |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `400`  | `categoryIds` vacío, con más de 6 o con alguno que no es UUID; más de 200 platos; textos de más de 200 caracteres; más de 30 ingredientes |
| `401`  | Sin sesión, o el backend no acepta el token                                                                                               |
| `403`  | El backend no permite el rol                                                                                                              |
| `413`  | El cuerpo pasa de 256 KB                                                                                                                  |
| `429`  | Más de 10 peticiones en un minuto desde la misma IP                                                                                       |
| `502`  | Falla el modelo o el backend con otro error                                                                                               |

Pasos: pide `GET /budgets/catalog?categoryId=&limit=100&page=` por familia (la primera página y, con su `total`, el resto en paralelo; tope de 5.000 candidatos), envía al modelo solo `id`, `description`, `format` y `categoryId`, y sanea la respuesta (IDs que no son candidatos, duplicados, directos repetidos en sugeridos y topes de 40 y 15). Si no hay candidatos, devuelve las listas vacías sin llamar al modelo.

> `GET /budgets/catalog` admite `limit` ≤ 100 (con `limit=500` responde `400`). La spec original suponía 500.

## 5. Propuesta de endpoint para backend

Cuando el backend absorba el análisis, un único endpoint sustituye a los dos server routes sin cambiar la UI:

```http
POST /recommendations
Authorization: Bearer <token>      # rol admin o commercial
Content-Type: multipart/form-data   # o JSON con imágenes en base64

images: 1..6 JPEG
```

Respuesta: `{ cuisine, dishes, direct, suggested }` con la forma de `MenuMatchDto` más los platos detectados. Con búsqueda semántica o embeddings sobre el catálogo se elimina el tope de 5.000 candidatos y la elección previa de familias. Solo cambiaría `recommenderRepository`.
