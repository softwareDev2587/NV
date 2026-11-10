# SPEC 19 — Endurecimiento de seguridad: sesión, IA, XSS y cabeceras

> **Status:** Aprobado
> **Depends on:** Ninguna (revisada tras implementar la SPEC 18 y planificar la SPEC 20)
> **Date:** 2026-11-08 (revisión: 2026-11-10)
> **Objective:** Corregir las vulnerabilidades del análisis de seguridad del 2026-11-08: sesión fabricable, credenciales en el repositorio, rutas de IA abiertas, XSS en el chat, refresh token expuesto, cierre de sesión sin revocar y falta de cabeceras y límites de uso.

## Why this spec exists

El análisis de seguridad del 2026-11-08 encontró estos fallos en el código actual:

| Id  | Gravedad | Hallazgo                                                                                                                                                          |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Crítica  | `server/api/auth/session.post.ts` guarda como sesión lo que reciba. Cualquiera se crea una sesión con cualquier rol sin credenciales.                             |
| C2  | Crítica  | `.test.txt` contiene el email y la contraseña de usuarios reales (admin, comercial y solo lectura). Está versionado desde `7cb4d4d` y subido a `origin`.          |
| A1  | Alta     | `server/api/ai/chat.post.ts` y `review-analyzer.post.ts` no piden sesión. Cualquiera usa la clave de Gemini, y `chat` es un proxy sin prompt de sistema.          |
| A2  | Alta     | `AiChat.vue` pinta con `v-html` el HTML de `marked` sin sanear. Una reseña de Google puede hacer que el modelo devuelva HTML con script.                          |
| M1  | Media    | `nuxt-auth-utils` envía al navegador toda la sesión salvo `secure`, incluido el `refreshToken`.                                                                   |
| M2  | Media    | `useAuth.logout` borra la cookie, pero no llama a `/user/auth/logout`: los tokens siguen valiendo.                                                                |
| M3  | Media    | No hay CSP, cabeceras de seguridad ni límite de peticiones en las rutas de Nitro.                                                                                 |
| B1  | Baja     | `refresh.post.ts` lee `session.refreshToken`, pero el token está en `session.tokens.refreshToken`. La renovación nunca funciona y reenvía el mensaje del backend. |
| B2  | Baja     | `server/api/fetch-me.get.ts` es un endpoint de prueba sin uso.                                                                                                    |
| B3  | Baja     | La clave pública de Google Maps debe estar restringida en GCP. No se ha comprobado.                                                                               |

C1 y A2 juntos permiten algo grave: el script inyectado lee los tokens de `useUserSession()` y llama al backend como el comercial. La SPEC 18 no depende de C1: sus rutas validan el token y el rol contra el backend antes de llamar al modelo.

### Revisión del 2026-11-10 (SPEC 18 implementada, SPEC 20 en borrador)

El endurecimiento propio del recomendador (validación de entrada, saneado de la salida, acceso validado por el backend, sin `v-html`) ya está en la SPEC 18. Esta spec cubre lo transversal que la SPEC 18 le delegó (límite de peticiones, tamaño de cuerpo y comprobaciones de producción) y lo que cambia con el código nuevo:

| Id  | Gravedad | Hallazgo                                                                                                                                                                                                                                                              |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M4  | Media    | El recomendador llama a sus rutas de Nitro con `$fetch`, no con `$api`. Si el `accessToken` caduca, `backendFetch` responde `401` y el análisis falla con «La sesión ha caducado», aunque B1 esté arreglado: nadie renueva el token ni reintenta.                     |
| M5  | Media    | La política de permisos por defecto de `nuxt-security` (`Permissions-Policy`) desactiva `geolocation` y `fullscreen`. Sin ajustarla, M3 rompería «Mi ubicación» de `/maps` (`useMaps.ts` usa `navigator.geolocation`) y el botón de pantalla completa de Google Maps. |
| B4  | Baja     | La SPEC 18 (RN-R08 y «Risks») deja para esta spec revisar la política de datos de OpenRouter y del proveedor final del modelo. Tampoco hay un tope de gasto en la clave `NUXT_OPENROUTER_API_KEY`.                                                                    |
| B5  | Baja     | El límite de 100 KB previsto para `/api/ai/**` también afecta a `menu-match`, que recibe hasta 200 platos. Y `menu-extract` necesita su regla de 4,5 MB de forma explícita, no condicional: la ruta ya existe.                                                        |

## Scope

**In:**

- **C2. Credenciales:**
  - Borrar `.test.txt` del repositorio y añadirlo a `.gitignore`.
  - Cambiar las contraseñas de los tres usuarios del fichero. Es un paso manual que no está en el código, y se hace antes de fusionar la rama.
  - No se reescribe el historial de git.
- **B2 y A1. Rutas sin uso:**
  - Borrar `server/api/fetch-me.get.ts`.
  - Borrar `server/api/ai/chat.post.ts`.
  - En `AiChat.vue`, `endpoint` pasa a ser una prop obligatoria, sin valor por defecto.
- **C1. Login en el servidor:**
  - Nueva ruta `server/api/auth/login.post.ts`:
    - valida el cuerpo con zod (`username` y `password`, el contrato de `LoginCommand`: el backend recibe el email en `username`) y responde `400` si no es válido;
    - llama a `/user/auth/login` del backend (`config.public.apiBase` + `AUTH_API_PATHS.login`);
    - mapea la respuesta con `buildSession` y crea la sesión con `setUserSession`.
  - Si el backend responde con error, la ruta devuelve el mismo `statusCode` y `data.errorCode`, para que `useAuth` siga mostrando el toast del código de error.
  - `useAuth.login` llama a `POST /api/auth/login` en lugar de `authRepository().login` + `POST /api/auth/session`.
  - Se borra `server/api/auth/session.post.ts`.
  - `authRepository.login` deja de usarse y se elimina.
- **M1 y B1. Refresh token solo en el servidor:**
  - El `refreshToken` se guarda en `secure.refreshToken` y deja de estar en `tokens`.
  - `tokens` solo contiene `accessToken`, que el plugin `api.ts` sigue enviando como `Bearer`.
  - `refresh.post.ts`:
    - lee `session.secure.refreshToken`;
    - escribe `tokens.accessToken` y `secure.refreshToken`;
    - responde `401` con el mensaje fijo `Unable to refresh session`, sin reenviar el del backend.
  - Tipos en `app/types/auth.d.ts`, con `SecureSessionData`.
  - `server/utils/backendFetch.ts` sigue leyendo `session.tokens.accessToken`: no cambia.
- **M4. Renovación del token en el recomendador:**
  - El plugin `api.ts` expone su `refreshAccessToken` (una sola renovación en curso a la vez) con `provide` como `$refreshAccessToken`.
  - `recommenderRepository` (`analyzeMenu` y `matchMenu`), ante un `401`, llama a `$refreshAccessToken` y reintenta **una vez**. Si la renovación falla, se mantiene el toast «La sesión ha caducado» y se va a `/login`, como hace `$api`.
  - No se renueva en el servidor dentro de `backendFetch`: con rotación de `refreshToken`, dos renovaciones a la vez (cliente y servidor) invalidarían la sesión.
- **M2. Cierre de sesión que revoca los tokens:**
  - Nueva ruta `server/api/auth/logout.post.ts`:
    - llama a `/user/auth/logout` con el `Bearer` y el `refreshToken` en el cuerpo;
    - borra la sesión con `clearUserSession` aunque el backend falle o no responda;
    - responde siempre `{ success: true }`.
  - `useAuth.logout` llama a `POST /api/auth/logout`, después a `fetchSession()` y navega a `/login`.
  - `useAuth.logout` **conserva** la llamada a `useBudgetPreload().clear()` que añadió la SPEC 18, antes de cerrar la sesión.
  - Contrato de `/user/auth/logout` comprobado contra el backend el 2026-11-10: `POST` con `Bearer`, responde `201` y revoca el `refreshToken` (después responde `403`). Acepta el `refreshToken` en el cuerpo y también sin cuerpo.
- **A1. `review-analyzer` protegido:**
  - `requireUserSession(event)` al principio del handler, para cualquier rol, porque `/maps` es visible para todos los roles.
  - Validación de entrada con zod (ver «Data model»). Si no es válida, responde `400`.
- **A2. HTML saneado en `AiChat.vue`:**
  - La salida de `marked` pasa por `DOMPurify.sanitize` antes del `v-html`.
  - Dependencia nueva: `dompurify`.
  - Los mensajes del usuario siguen con interpolación `{{ }}`.
- **M3. Cabeceras y límites con `nuxt-security`:**
  - Se añade el módulo `nuxt-security` a `nuxt.config.ts`.
  - Cabeceras por defecto del módulo, con una CSP que permita:
    - Google Maps (`maps.googleapis.com` y `*.gstatic.com`);
    - el origen de `NUXT_PUBLIC_API_BASE` en `connect-src` y en `img-src`;
    - `https://*.s3.eu-west-3.amazonaws.com` en `img-src`: las fotos de reclamaciones e incidencias se sirven desde S3, no desde el origen de la API;
    - `data:` y `blob:` en `img-src`, para las miniaturas (fotos del recomendador con `URL.createObjectURL`) y los PDF;
    - `worker-src 'self' blob:`, para el worker de `pdfjs-dist` de la SPEC 20;
    - **sin** `'unsafe-eval'`: la SPEC 20 configura `pdfjs-dist` con `isEvalSupported: false`.
  - **M5. `Permissions-Policy`:** `geolocation=(self)` y `fullscreen=(self)`; el resto, los valores por defecto del módulo. `camera` sigue desactivada: el recomendador usa `<input capture>`, que abre la cámara del sistema y no depende de esta cabecera (se comprueba en un móvil real).
  - `rateLimiter` global: 150 peticiones por minuto e IP.
  - `routeRules` para `/api/ai/**`:
    - `rateLimiter` de 10 peticiones por minuto e IP;
    - `requestSizeLimiter` de 100 KB.
  - **B5.** Reglas propias, más específicas que `/api/ai/**`:
    - `/api/ai/menu-extract`: `requestSizeLimiter` de 4,5 MB, el máximo que admite Vercel. Recibe hasta 6 imágenes JPEG (fotos o páginas de PDF de la SPEC 20) de 500 KB en base64, 3 MB decodificadas como máximo. El valor por defecto del módulo (2 MB) la rompería.
    - `/api/ai/menu-match`: `requestSizeLimiter` de 256 KB. Una carta de 200 platos con sus ingredientes ronda los 50 KB.
  - Se comprueba que las reglas específicas ganan a `/api/ai/**` al fusionarse, y si el `rateLimiter` cuenta por IP y ruta o solo por IP. Si cuenta solo por IP, 10 por minuto son 5 análisis del recomendador (2 llamadas cada uno), contando reintentos.
  - Al pasar el límite, la respuesta es `429`. El recomendador muestra un mensaje propio para el `429` (SPEC 20).
- **B3 y documentación:**
  - `README.md`: comprobaciones de producción.
    - Restringir la clave de Google Maps por dominio y por API en GCP.
    - Comprobar que la clave de Gemini es del nivel de pago, porque en el gratuito Google puede usar los datos enviados. En desarrollo se usa una clave gratuita; producción necesita una de pago.
    - **B4. OpenRouter** (recomendador, SPEC 18):
      - en la configuración de privacidad de la cuenta, desactivar los proveedores que entrenan con los datos o guardan las peticiones;
      - comprobar la política de datos del proveedor final de `deepseek/deepseek-v4.1-flash`;
      - fijar un límite de crédito en la clave de producción;
      - usar claves distintas para desarrollo y producción, solo en las variables de entorno de Vercel.
    - La app se despliega en Vercel: confirmar que `nuxt-security` ve la IP real del cliente (`x-forwarded-for`). El `rateLimiter` guarda los contadores en memoria de cada instancia, así que en Vercel el límite es orientativo, no estricto.
  - `AGENTS.md`: nueva sección «9. Seguridad» con las reglas:
    - toda ruta de `server/api/` exige `requireUserSession` salvo `auth/login`, `auth/refresh` y `auth/logout`;
    - una ruta de IA restringida por rol valida el token contra el backend (`backendFetch`) antes de llamar al modelo; el rol de la cookie solo decide qué ve la UI;
    - toda ruta de IA valida la entrada con zod, limita la salida del modelo con `.max()` y no reenvía errores del proveedor;
    - el cliente nunca escribe la sesión;
    - `v-html` solo con contenido pasado por `DOMPurify`; el texto que devuelve un modelo, salvo el markdown del chat, se pinta con interpolación;
    - el `refreshToken` vive en `secure`;
    - una ruta nueva de `server/api/ai/` con un cuerpo de más de 100 KB necesita su `requestSizeLimiter` propio.

**Out of scope (for future specs):**

- Reescribir el historial de git para eliminar `.test.txt`.
- Validación y saneado propios de las rutas del recomendador (están en la SPEC 18) y la cancelación del modelo en el servidor (SPEC 20).
- Protección CSRF con token. La cookie de sesión es `SameSite=Lax` y las rutas que modifican usan `POST`.
- Límite de uso por usuario en lugar de por IP.
- Auditoría de seguridad del backend (validación del JWT, permisos por rol en cada endpoint).
- Monitorizar y alertar sobre el gasto de Gemini y de OpenRouter (más allá del límite de crédito de la clave).
- Tests automatizados.

## Data model

Sesión (`app/types/auth.d.ts`):

```ts
declare module '#auth-utils' {
  interface User extends AppUser {}

  interface UserSession {
    tokens: { accessToken: string } // visible en el cliente; el plugin api.ts lo usa
    loggedInAt: number
  }

  interface SecureSessionData {
    refreshToken: string // solo en el servidor; nunca llega a /api/_auth/session
  }
}
```

El tipo de dominio `Session` (`auth/domain/Session.ts`) no cambia: sigue siendo la respuesta mapeada del backend, con los dos tokens. La ruta de login la reparte entre `tokens` y `secure`.

Contratos de las rutas de Nitro:

```ts
// POST /api/auth/login
// body: LoginCommand ({ username: string; password: string }), username es el email
// 200: { success: true }
// error: mismo statusCode que el backend y data: { errorCode }

// POST /api/auth/logout
// body: vacío. 200: { success: true }, siempre

// POST /api/auth/refresh (sin cambios de contrato)
// 200: { accessToken: string }. 401: 'Unable to refresh session'
```

Validación de entrada de `review-analyzer` (zod, en el handler):

```ts
// messages: 1..30 UIMessage; texto de cada parte ≤ 2000 caracteres en los del usuario
// y ≤ 20000 en los del asistente (vuelven en el historial y suelen pasar de 2000)
// context.restaurantName: string ≤ 200
// context.reviews: 0..10 { author? ≤ 200, text? ≤ 2000, rating? 0..5, relativePublishTimeDescription? ≤ 100 }
```

Conventions:

- Los límites de `nuxt-security` se declaran en `nuxt.config.ts` (`security` y `routeRules`), no en cada ruta.
- El mensaje de error de las rutas de autenticación nunca reenvía el texto del backend, salvo `errorCode` en el login.

## Implementation plan

1. **Credenciales:**
   - Cambiar las contraseñas de los tres usuarios de `.test.txt` (paso manual).
   - `git rm .test.txt` y añadir `.test.txt` a `.gitignore`.
   - Comprobación: `git ls-files | grep test.txt` no devuelve nada.
2. **Rutas sin uso:**
   - Borrar `fetch-me.get.ts` y `ai/chat.post.ts`.
   - `endpoint` obligatorio en `AiChat.vue`.
   - Comprobación: `POST /api/ai/chat` y `GET /api/fetch-me` responden `404`, y el analizador de reseñas de `/maps/[id]` sigue funcionando.
3. **Login en el servidor:**
   - `server/api/auth/login.post.ts`.
   - `useAuth.login` llama a la ruta nueva.
   - Borrar `session.post.ts` y `authRepository.login`.
   - Comprobación:
     - el login con admin y con comercial funciona;
     - una contraseña errónea muestra el mismo toast que hoy;
     - `POST /api/auth/session` responde `404`.
4. **Refresh token en `secure`:**
   - Tipos en `auth.d.ts`.
   - El login reparte los tokens entre `tokens` y `secure`.
   - Arreglar `refresh.post.ts`.
   - Comprobación:
     - `GET /api/_auth/session` no contiene `refreshToken`;
     - con un `accessToken` caducado, la siguiente llamada a `$api` se renueva sola y no lleva a `/login`.
   - **M4:** `$refreshAccessToken` en `api.ts` y reintento en `recommenderRepository`.
     - Comprobación: con un `accessToken` caducado, «Analizar carta» termina sin pasar por `/login` y sin toast de sesión.
5. **Cierre de sesión:**
   - Confirmar con backend el contrato de `/user/auth/logout`.
   - `server/api/auth/logout.post.ts` y `useAuth.logout`, conservando el borrado de la precarga.
   - Comprobación:
     - tras cerrar sesión, el `refreshToken` anterior ya no renueva en el backend;
     - con el backend caído, se cierra la sesión igualmente;
     - `nv:budget-preload:v1` no está en `sessionStorage` tras cerrar sesión.
6. **`review-analyzer` protegido:**
   - `requireUserSession` y validación zod.
   - Comprobación: sin sesión responde `401`, con 31 mensajes responde `400`, y con sesión de `read_only` funciona.
7. **XSS en `AiChat.vue`:**
   - Instalar `dompurify` y sanear el HTML de `marked`.
   - Comprobación: un mensaje del asistente con `<img src=x onerror=alert(1)>` se pinta sin ejecutar nada, y las negritas y listas se siguen viendo.
8. **`nuxt-security`:**
   - Instalar el módulo y configurar cabeceras, CSP, `Permissions-Policy`, `rateLimiter` global y `routeRules` de `/api/ai/**`, `menu-extract` y `menu-match`.
   - Comprobación con el MCP de Playwright, sin errores de CSP ni de `Permissions-Policy` en consola:
     - el mapa de `/maps` carga, «Mi ubicación» pide permiso y centra el mapa, y la pantalla completa funciona;
     - las fotos de `/incidents/[id]` se ven;
     - el PDF de presupuestos se genera;
     - el formulario público de `/claims` envía fotos;
     - `/recommender`: se ven las miniaturas, un análisis completo con 6 fotos de 500 KB termina, y (si la SPEC 20 está implementada) un PDF se convierte en páginas;
     - `/budgets/new?from=recommender` carga las líneas precargadas.
   - En un móvil real, «Hacer foto» del recomendador abre la cámara.
   - Comprobación de límites:
     - la petición 11 a `/api/ai/review-analyzer` en el mismo minuto responde `429`;
     - un cuerpo de 300 KB en `menu-match` y uno de 4,6 MB en `menu-extract` son rechazados.
9. **Documentación:**
   - `README.md`: comprobaciones de producción, incluidas las de OpenRouter.
   - `AGENTS.md`: sección «9. Seguridad».
10. **Pulido:** `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [ ] `.test.txt` no está en `git ls-files` y figura en `.gitignore`.
- [ ] Las contraseñas que estaban en `.test.txt` ya no permiten entrar.
- [ ] `POST /api/auth/session`, `POST /api/ai/chat` y `GET /api/fetch-me` responden `404`.
- [ ] El login con credenciales válidas entra y redirige según el rol, igual que antes.
- [ ] El login con credenciales erróneas muestra el toast del `errorCode` del backend.
- [ ] Sin pasar por `/api/auth/login` no hay forma de obtener una cookie de sesión válida.
- [ ] `GET /api/_auth/session` devuelve `user`, `tokens.accessToken` y `loggedInAt`, y no devuelve `refreshToken`.
- [ ] Con el `accessToken` caducado, la siguiente llamada al backend renueva el token sin volver a `/login`.
- [ ] Si la renovación falla, la respuesta es `401` con `Unable to refresh session` y se vuelve a `/login`.
- [ ] Con el `accessToken` caducado, el recomendador renueva el token y completa el análisis sin volver a `/login` (M4).
- [ ] Tras «Cerrar sesión», el `refreshToken` anterior es rechazado por el backend, y la precarga de presupuesto se ha borrado.
- [ ] Con el backend caído, «Cerrar sesión» borra la sesión y lleva a `/login`.
- [ ] `POST /api/ai/review-analyzer` sin sesión responde `401`, y con una entrada fuera de límites responde `400`.
- [ ] Un mensaje del asistente con HTML que incluye `onerror` o `<script>` no ejecuta código.
- [ ] El markdown del asistente (negritas, listas, encabezados) se sigue viendo con formato.
- [ ] Las respuestas incluyen `Content-Security-Policy`, `X-Frame-Options`, `Strict-Transport-Security` y `Permissions-Policy` con `geolocation=(self)` y `fullscreen=(self)`.
- [ ] La CSP no incluye `'unsafe-eval'`.
- [ ] `/maps` (con geolocalización y pantalla completa), `/incidents/[id]`, la exportación de presupuestos, `/claims` y `/recommender` funcionan sin errores de CSP en consola (verificación MCP).
- [ ] La petición 11 a `/api/ai/**` en un minuto desde la misma IP responde `429`.
- [ ] Un cuerpo de más de 100 KB en `/api/ai/review-analyzer` es rechazado.
- [ ] `menu-extract` admite 6 imágenes de 500 KB y rechaza más de 4,5 MB; `menu-match` admite una carta de 200 platos y rechaza más de 256 KB.
- [ ] `README.md` incluye las comprobaciones de producción (clave de Maps, nivel de Gemini, privacidad y límite de crédito de OpenRouter e IP detrás de proxy).
- [ ] `AGENTS.md` incluye la sección «9. Seguridad».
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** una sola spec para todos los hallazgos del código actual. Son cambios pequeños y se revisan mejor juntos. La validación propia del recomendador queda en la SPEC 18; aquí van los límites, cabeceras y comprobaciones que le afectan.
- **Sí:** reintento con renovación en el cliente para el recomendador (M4). Reutiliza la renovación única de `api.ts` y evita dos renovaciones a la vez.
- **No:** renovar el token dentro de `backendFetch`. Con rotación de `refreshToken`, competiría con la renovación del cliente.
- **Sí:** `Permissions-Policy` con `geolocation` y `fullscreen` para el propio origen. `/maps` los usa; el resto de permisos sigue desactivado.
- **Sí:** reglas de tamaño propias para `menu-extract` (4,5 MB) y `menu-match` (256 KB). El límite general de 100 KB rompería las dos.
- **Sí:** login en el servidor. Es la única forma de que el cliente no escriba la sesión.
- **No:** validar en `session.post.ts` el token recibido. Necesita un endpoint de perfil que no está en `AUTH_API_PATHS`, y deja la ruta abierta a sesiones con datos de usuario manipulados.
- **Sí:** borrar `.test.txt` y cambiar las contraseñas sin reescribir el historial. El repositorio es privado y, cambiadas las contraseñas, el historial ya no sirve de nada.
- **No:** `git filter-repo` y forzar el push. Obliga a todo el equipo a volver a clonar y no aporta nada si las contraseñas ya no valen.
- **Sí:** borrar `/api/ai/chat`. Ninguna pantalla la usa y es un proxy sin restricciones a Gemini.
- **Sí:** `review-analyzer` para cualquier rol con sesión. `/maps` lo ven todos los roles.
- **Sí:** DOMPurify sobre la salida de `marked`. Se conserva el formato y se sanea con una librería mantenida.
- **No:** desactivar el HTML con un renderer de `marked`. Es más frágil ante enlaces `javascript:` y cambios de versión.
- **Sí:** `refreshToken` en `secure`. La renovación ya ocurre en el servidor, así que el navegador no lo necesita.
- **No:** quitar también el `accessToken` del cliente. Obligaría a pasar todas las llamadas al backend por un proxy de Nitro.
- **Sí:** el logout borra la sesión aunque el backend falle. El usuario debe poder salir siempre.
- **Sí:** el logout envía `Bearer` y el `refreshToken` en el cuerpo. Comprobado contra el backend el 2026-11-10: responde `201` y revoca los tokens.
- **Sí:** `Referrer-Policy: strict-origin-when-cross-origin` en lugar del `no-referrer` del módulo. Google Maps valida la clave por `Referer`, y B3 la restringe por dominio.
- **No:** `xssValidator` ni `corsHandler` de `nuxt-security`. Las entradas se validan con zod en cada ruta, y el filtro rechazaría reseñas o contraseñas con `<` o `>`. Todo es del mismo origen, y el `corsHandler` por defecto enviaría `Access-Control-Allow-Origin: *`.
- **Sí:** en `script-src-attr`, `'unsafe-hashes'` con el hash del único manejador en línea, el `onerror` que `NuxtImg` pone en SSR.
- **Sí:** iconos de Lucide en el bundle del cliente (`icon.clientBundle.scan`) y sin salto a `api.iconify.design` (`fallbackToApi: false`). Al navegar justo después de la hidratación, `@nuxt/icon` pedía los iconos a la API pública, y la CSP los bloquea.
- **Sí:** `nuxt-security`. Trae cabeceras, CSP, límite por IP y límite de tamaño, configurables por ruta.
- **No:** cabeceras a mano en `routeRules` y limitador propio. Es más código que mantener.
- **Sí:** 150 peticiones por minuto en general y 10 en `/api/ai/**`. Cada análisis del recomendador hace dos llamadas, así que caben cinco análisis por minuto.
- **Sí:** límite por IP en esta spec. El límite por usuario queda para cuando haga falta.
- **Comprobado (2026-11-10):** el `rateLimiter` de `nuxt-security` cuenta por IP y por regla de `routeRules`: `review-analyzer` (regla `/api/ai/**`), `menu-extract` y `menu-match` tienen contadores distintos, así que caben 10 análisis del recomendador por minuto. Las reglas específicas ganan a `/api/ai/**` al fusionarse. El módulo deja pasar `tokensPerInterval + 1` peticiones, así que se configura `n - 1` para que la petición `n + 1` responda `429`.

## Risks

| Risk                                                                                      | Mitigation                                                                                                                                |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| La CSP bloquea Google Maps, las fotos de incidencias o la generación del PDF              | Comprobación con el MCP de Playwright en las cuatro pantallas del paso 8, con la consola limpia                                           |
| Detrás de un proxy todas las peticiones llegan con la misma IP y el límite afecta a todos | Comprobación de producción en `README.md`. Si pasa, se configura la cabecera de IP real del proxy                                         |
| `rateLimiter` en memoria con varias instancias de Nitro                                   | Cada instancia cuenta por su lado: el límite real es más alto, pero sigue frenando el abuso. Un almacén compartido va en otra spec        |
| Las sesiones abiertas antes del despliegue tienen el `refreshToken` dentro de `tokens`    | La primera renovación falla y el usuario vuelve a iniciar sesión una vez                                                                  |
| El backend no tiene `/user/auth/logout` o pide otro formato                               | Se confirma antes del paso 5. Mientras tanto, el logout sigue borrando la sesión en Nuxt                                                  |
| El historial de git conserva las contraseñas antiguas                                     | Se cambian antes de fusionar. Si el repositorio se comparte fuera del equipo, se reescribe el historial en otra spec                      |
| `Permissions-Policy` o la CSP rompen `/maps`, la cámara o el PDF del recomendador         | `geolocation` y `fullscreen` permitidos, `worker-src` con `blob:`, verificación MCP de `/maps` y `/recommender` y prueba en un móvil real |
| Varios comerciales detrás de la misma IP (wifi de la oficina) comparten el límite de IA   | 10 por minuto bastan para el uso real. Si se queda corto, se sube el límite de `menu-*` o se pasa a límite por usuario                    |
| Una clave de OpenRouter filtrada o abusada genera gasto sin tope                          | Límite de crédito en la clave de producción y claves distintas por entorno (B4)                                                           |

## What is **not** in this spec

- Reescribir el historial de git.
- Validación propia del recomendador (SPEC 18) y cancelación del modelo en el servidor (SPEC 20).
- CSRF con token, límite por usuario y almacén compartido para el límite.
- Auditoría del backend.
- Alertas de gasto de Gemini y OpenRouter.
- Tests automatizados.
