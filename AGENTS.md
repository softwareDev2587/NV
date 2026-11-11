# Contexto para Agentes AI: Estructura Modular DDD

Este documento describe la arquitectura modular basada en **Domain-Driven Design (DDD)** simplificado que rige el proyecto. Utiliza este contexto como la "fuente de la verdad" para generar, refactorizar o analizar código.

La arquitectura se divide estrictamente en 3 capas por módulo: **Domain**, **Infra** y **UI**.

## Estructura de Directorios

Cada funcionalidad principal reside en `app/modules/[nombre-modulo]` y sigue esta estructura jerárquica:

```
app/modules/[nombre-modulo]/
├── domain/                  # 1. Pura lógica de negocio, tipos limpios y mappers. Indep. del framework.
│   ├── [Entidad].ts         # Tipo/Clase de dominio + Función constructora (Mapper)
│   └── index.ts             # Barrel file
├── infra/                   # 2. Comunicación externa (API), DTOs y Repositorios.
│   ├── dto/                 # Interfaces exactas de respuestas API (Backend mirror)
│   ├── command/             # Interfaces para payloads de escritura (POST/PUT/PATCH)
│   ├── queries/             # Interfaces para parámetros de lectura (GET params)
│   ├── mock/                # (Opcional) Mocks temporales mientras el backend no expone el endpoint
│   ├── [nombre]ApiPaths.ts  # Constantes con endpoints de API
│   ├── [nombre]Repository.ts# Implementación de llamadas HTTP -> Retorna Entidades de Dominio
│   └── index.ts             # Barrel file
├── ui/                      # 3. Capa de Presentación (Vue/Nuxt)
│   ├── components/          # Componentes Vue tontos o inteligentes
│   ├── composables/         # Lógica de estado UI, llamadas al repo y gestión de errores
│   ├── pdf/                 # (Opcional) Definiciones de documentos PDF (pdfmake)
│   ├── utils/               # (Opcional) Utilidades de navegador (p. ej. compressImage, pdfToImages)
│   └── [nombre].es.ts       # Archivo de internacionalización/textos (i18n)
└── index.ts                 # (Opcional) API pública para otros módulos (ver 3.2)
```

---

## Patrones de Implementación

### 1. Capa de Dominio (`domain/`)

Define "qué es" el dato en nuestra aplicación. **NO** debe tener dependencias de Nuxt ni de la API externa directamente, salvo para importar tipos DTO si es necesario para el mapper.

**Archivo: `domain/User.ts`**

```typescript
import type { UserDto } from '../infra'

// Tipo Limpio: Lo que la UI y la app consumen.
export type User = {
  id: string
  fullName: string // Propiedades computadas/formateadas listas para usar
  email: string
  // ...
}

// Mapper (Factory Function): Transforma DTO (sucio/externo) -> Domain (limpio/interno)
export const buildUser = (userDto: UserDto): User => {
  return {
    id: userDto.id,
    fullName: `${userDto.name} ${userDto.surname}`, // Lógica de transformación aquí
    email: userDto.email
    // Manejo de nulls/undefineds seguros
  }
}
```

### 2. Capa de Infraestructura (`infra/`)

Gestiona el "cómo" se obtienen los datos. Aísla la API del resto de la app.

**Archivo: `infra/[nombre]ApiPaths.ts`**

```typescript
export const AUTH_API_PATHS = Object.freeze({
  login: '/user/auth/login',
  me: '/user/profile'
})
```

**Archivo: `infra/[nombre]Repository.ts`**
Debe ser una función (`factory`) que usa composables de Nuxt (`useNuxtApp` para `$api`).
**REGLA DE ORO:** El repositorio SIEMPRE retorna entidades de **Dominio**, NUNCA DTOs puros.

```typescript
import { buildUser, type User } from '../domain'
import { AUTH_API_PATHS } from './authApiPaths'

export const authRepository = () => {
  const { $api } = useNuxtApp()

  return {
    // Recibe Commands/Types primitivos, retorna Promesa de Entidad de Dominio
    login: async (payload: LoginCommand): Promise<Session> => {
      const response = await $api<SessionDto>(AUTH_API_PATHS.login, {
        method: 'POST',
        body: payload
      })
      // Mapeo inmediato de DTO a Dominio
      return buildSession(response)
    },

    getProfile: async (): Promise<User> => {
      const response = await $api<UserDto>(AUTH_API_PATHS.me)
      return buildUser(response)
    }
  }
}
```

### 3. Capa de UI (`ui/`)

Contiene la interfaz y la lógica de estado local.

**Composables (`ui/composables/use[Nombre].ts`)**
Actúan como controladores. Conectan `infra` con `components`. Gestionan:

- Estado de carga (`loading`)
- Manejo de errores (`try/catch` + `useErrorToast`)
- Redirecciones (`useRouter`)
- Llamadas al repositorio

```typescript
import { authRepository } from '~/modules/auth/infra'

export const useAuth = () => {
  const loading = ref(false)
  const { showError } = useErrorToast()

  const login = async (credentials: LoginCommand) => {
    loading.value = true
    try {
      // Llamada al repositorio
      const session = await authRepository().login(credentials)
      // Lógica de éxito...
    } catch (err) {
      // Manejo centralizado de errores
      showError(err)
    } finally {
      loading.value = false
    }
  }

  return { login, loading }
}
```

**Componentes (`ui/components/`)**
Deben ser lo más declarativos posible, delegando lógica compleja a los composables.
Usan `zod` para validación de formularios si es necesario.

**Módulos actuales:** `ai`, `auth`, `budgets`, `claims` (reclamaciones públicas e incidencias), `clients`, `commercial-management`, `maps`, `products`, `recommender` (recomendador de productos a partir de la carta del restaurante), `shared` (composables, utilidades y componentes comunes) y `users`. Las páginas (`app/pages/`) solo componen componentes de los módulos; no contienen lógica de negocio.

### 3.1 Tablas y filtros compartidos

Las tablas paginadas usan los componentes de `shared`: `TablePagination` (tramo y total de registros, paginador, selector de registros por página y campo «Ir a página»; emite `update:page` y `update:limit`) y `ClearFiltersButton` (botón con el número de filtros aplicados, desactivado sin filtros; se apoya en `countActiveFilters` de `shared/utils/filters.ts`). El estado de paginación lo gestiona `usePaginatedList` (`shared/ui/composables`): recibe `page`, `limit`, `filters` y `fetch`, expone `changePage` y `changeLimit` (que vuelve a la página 1), y recarga con un debounce de 300 ms al cambiar `filters`; las páginas lo conectan con `@update:page="changePage"` y `@update:limit="changeLimit"`, nunca con manejadores en línea. Los errores del backend se leen con `shared/utils/errors.ts` (`getErrorCode`, `getErrorStatus` y `resolveErrorKey`, que da la clave i18n del módulo si existe o el propio código), nunca con `data?.errorCode` directamente. La lupa solo va en el primer filtro de cada tabla. La raíz `/` no tiene contenido: redirige a `getHomePath(role)` (`/clients` para `admin` y `commercial`, `/maps` para el resto).

### 3.2 Dependencias entre módulos

Solo se permiten estas dependencias, y siempre a través del `index.ts` raíz del módulo de destino (`~/modules/budgets`, nunca `~/modules/budgets/domain`):

- `recommender → budgets` (`BudgetCatalogProduct`, `buildBudgetCatalogProduct`, `BudgetCatalogProductDto`, `useBudgetPreload`).
- `budgets → clients` (`Client`, `clientsRepository`) y `budgets → users` (`User`, `usersRepository`).
- `auth → users` (`UserRole`, `User`).
- Todos → `shared`. `shared` no tiene `index.ts`: se importa por ruta (`shared/utils/*`, `shared/infra/Error`), y sus componentes y composables se autoimportan.

Una dependencia nueva se añade aquí y en el `index.ts` del módulo de destino, que expone solo lo que se usa fuera.

`server/` puede importar de `app/modules` solo constantes, tipos y mappers puros (rutas de API, límites, DTOs, `buildSession`, `normalizeDishName`), por ruta de archivo y nunca por un barrel que reexporte un repositorio o un composable: Nitro no tiene `useNuxtApp`. Por eso `auth/domain/User.ts` y `auth/infra/dto/userDto.ts`, que alcanza `server/api/auth/login`, importan `users` por ruta interna: es la única excepción a la regla del `index.ts` raíz.

### 3.3 Comprobación de tipos

`pnpm typecheck` (`nuxt typecheck`, con `vue-tsc`) comprueba la app y `server/`. Pásalo junto con `pnpm lint` antes de cerrar una spec, sobre todo al mover tipos o archivos. Los tipos de Google Maps vienen de `@types/google.maps` (`app/types/google-maps.d.ts`).

### 4. Mocks de backend

Cuando el backend aún no expone un endpoint, el repositorio elige entre mock y API real con un flag de `runtimeConfig.public`, de forma que la UI no cambia al migrar:

- `useClaimMocks` (`NUXT_PUBLIC_USE_CLAIM_MOCKS`): reclamaciones e incidencias, incluidos los comentarios internos.

Presupuestos ya no usa mocks: llama siempre al backend real (SPEC 16).

Los mocks viven en `infra/mock/` y se eliminan cuando el backend cubre el endpoint. Los DTOs y commands deben reflejar el contrato real, no el del mock.

### 5. Roles y rutas

La protección de rutas se declara en la página con `definePageMeta({ middleware: ['role'], allowedRoles: [...] })`. Roles: `admin`, `commercial`, `read_only`, `coordinator`. La visibilidad del menú lateral está en `shared/ui/components/dashboard/DashboardSideBar.vue` y debe mantenerse coherente con `allowedRoles`.

### 6. Textos (i18n)

Todos los textos de UI van en el archivo `ui/[nombre].es.ts` del módulo, nunca literales en componentes nuevos.

### 7. Iconos

Una sola librería: **Lucide** (`i-lucide-*`), instalada como `@iconify-json/lucide` para que `@nuxt/icon` la sirva en local. No uses `i-heroicons-*`, `i-mdi-*` ni otros sets. Para un icono relleno (p. ej. una estrella) usa el de Lucide con `fill-current`.

### 8. Notificaciones (toasts)

Las notificaciones aparecen abajo a la derecha y desaparecen solas a los **1,5 s**. La duración es global y se define en `app/app.vue` (`<UApp :toaster="{ duration: 1500 }">`); no pongas `duration` en cada `toast.add` salvo que un caso concreto necesite más tiempo (p. ej. un error largo).

### 9. Seguridad

Reglas de la SPEC 19. Las cabeceras, la CSP y los límites están en `nuxt.config.ts` (`security` y `routeRules`, con `nuxt-security`), nunca en cada ruta.

- Toda ruta de `server/api/` exige `requireUserSession`, salvo `auth/login`, `auth/refresh` y `auth/logout`.
- Una ruta de IA restringida por rol valida el token contra el backend (`backendFetch`) antes de llamar al modelo. El rol de la cookie solo decide qué ve la UI.
- Toda ruta de IA valida la entrada con zod, limita la salida del modelo con `.max()` y no reenvía errores del proveedor. Usa `server/utils/aiRoute.ts`: `parseBody` (400 con mensaje fijo), `modelAbortSignal` (tiempo máximo y cancelación del cliente) y `handleModelError` (499 sin log si el cliente canceló; si no, log recortado y 502). Las URL del backend se construyen con `backendUrl` (`server/utils/backendUrl.ts`).
- El cliente llama a las rutas de Nitro con `$serverApi` (`plugins/api.ts`), que renueva el token ante un 401 como `$api`; un repositorio no gestiona la sesión ni navega.
- El cliente nunca escribe la sesión: la crea `POST /api/auth/login` tras validar las credenciales con el backend.
- `v-html` solo con contenido pasado por `DOMPurify`. El texto que devuelve un modelo, salvo el markdown del chat, se pinta con interpolación.
- El `refreshToken` vive en `secure` (`SecureSessionData`) y nunca llega al navegador. En `tokens` solo va el `accessToken`.
- Una ruta nueva de `server/api/ai/` con un cuerpo de más de 100 KB necesita su `requestSizeLimiter` propio en `routeRules`.
- Un origen externo nuevo (imágenes, `fetch`, scripts) se añade a la CSP de `nuxt.config.ts`; si no, el navegador lo bloquea.

---

## Flujo de Trabajo para Nuevas Funcionalidades

1.  **Infra (DTOs)**: Define la interfaz de respuesta del backend en `infra/dto`.
2.  **Dominio**: Define el tipo ideal para la UI en `domain/` y crea la función `buildEntity` para transformar el DTO.
3.  **Infra (Repo)**: Crea/Actualiza el repositorio en `infra/` para llamar a la API y retornar el objeto de dominio mapeado.
4.  **UI (Composable)**: Crea un composable que consuma el repositorio y exponga estado reactivo.
5.  **UI (Component)**: Construye la vista consumiendo el composable.

**Nota:** Usa el módulo `auth` como referencia canónica si tienes dudas.

---

## Documentación y specs

- Cada funcionalidad nace de una spec numerada en `specs/NN-nombre.md` y se implementa en una rama `spec-NN-...` con commits `feat(<modulo>): ... (SPEC NN)`.
- La documentación de referencia está en `docs/`:
  - `claims-flujo-funcional.md`, `claims-endpoints.md`, `claims-incidents-endpoints.md`, `claims-incidents-comments-backend.md` (reclamaciones, incidencias y comentarios internos).
  - `budgets-flujo-funcional.md`, `budgets-endpoints.md` (presupuestos).
  - `recommender-flujo-funcional.md` (recomendador: flujo, reglas, contratos de los server routes de IA).
- **Al cambiar el comportamiento de una funcionalidad, actualiza el `docs/*-flujo-funcional.md` correspondiente** (y el contrato de endpoints si cambian payloads). Si ambos discrepan, manda el contrato de endpoints.
- Lee el documento funcional del módulo antes de modificarlo: contiene las reglas de negocio acordadas (p. ej. cálculo de descuentos y precio mínimo en presupuestos, o permisos de comentarios en incidencias).
