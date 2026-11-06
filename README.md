# Nicolás y Valero — Frontend

Aplicación web (Nuxt 4) de gestión comercial para Nicolás y Valero. Incluye un panel privado para el equipo (clientes, productos, presupuestos, incidencias, prospección en mapas, gestión comercial y usuarios) y un flujo público de reclamaciones para clientes.

El backend es externo (API REST con JWT). Este repositorio es solo el frontend.

## 🚀 Stack tecnológico

- **Nuxt 4** + **Vue 3** + **TypeScript**
- **Nuxt UI 4** + **Tailwind CSS 4** (componentes e iconos Lucide)
- **nuxt-auth-utils** — sesión con cookie cifrada y tokens JWT (access + refresh)
- **@nuxtjs/i18n** — textos en español (`es`), un archivo `*.es.ts` por módulo
- **Zod** — validación de formularios
- **pdfmake** — generación del PDF de presupuestos en el navegador
- **vue3-google-map** — mapa de prospección
- **Vercel AI SDK (`ai`, `@ai-sdk/google`)** — chat y análisis de reseñas con Gemini, servido desde `server/api/ai`
- **ESLint + Prettier**
- **pnpm** como gestor de paquetes

## 🧭 Funcionalidades

| Módulo            | Ruta                           | Roles                 | Descripción                                                                                                                                     |
| ----------------- | ------------------------------ | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth              | `/login`                       | público               | Login con backend externo, refresh de token automático                                                                                          |
| Reclamaciones     | `/claims`                      | público               | Flujo en 4 pasos: verificar albarán, elegir productos, motivo/unidades/fotos, envío y confirmación                                              |
| Incidencias       | `/incidents`, `/incidents/:id` | `admin`, `commercial` | Listado paginado con filtros, detalle con fotos, datos del cliente, cambio de estado y **comentarios internos** (crear, editar y borrar)        |
| Presupuestos      | `/budgets`, `/budgets/new`     | `admin`, `commercial` | Listado paginado con vista previa PDF; generador con cliente, comercial, catálogo, líneas editables, descuentos, resumen, PDF y envío por email |
| Productos         | `/products`                    | `admin`, `commercial` | Listado de productos                                                                                                                            |
| Clientes          | `/clients`                     | `admin`, `commercial` | Listado de clientes                                                                                                                             |
| Mapas             | `/maps`                        | autenticado           | Prospección de locales cercanos, ficha, reseñas analizadas con IA, lista negra (`/maps/blacklist`)                                              |
| Gestión comercial | `/commercial-management`       | `commercial`          | Seguimiento de locales asignados e historial de interacciones                                                                                   |
| Usuarios          | `/users`                       | `admin`               | Alta, edición y cambio de contraseña                                                                                                            |

Los roles existentes son `admin`, `commercial`, `read_only` y `coordinator`. Las rutas se protegen con `auth.global.ts` (sesión) y `role.ts` (`definePageMeta({ allowedRoles })`).

## 📋 Requisitos previos

- **Node.js** 18 o superior
- **pnpm** (ver `packageManager` en `package.json`)
- Un backend accesible con la API de Nicolás y Valero (o activar los mocks, ver más abajo)

## 🔧 Instalación

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

La aplicación queda en `http://localhost:3000`. El script `dev` carga `.env.local` (`nuxt dev --dotenv .env.local`).

### Variables de entorno

| Variable                            | Descripción                                                                                          |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `NUXT_PUBLIC_API_BASE`              | URL base del backend                                                                                 |
| `NUXT_APP_SECRET`                   | Contraseña de cifrado de sesión (mín. 32 caracteres; `openssl rand -base64 32`)                      |
| `NUXT_GOOGLE_GENERATIVE_AI_API_KEY` | API key de Gemini para `server/api/ai/*`. Sin ella el handler de chat lanza error al iniciarse       |
| `NUXT_PUBLIC_GOOGLE_MAPS_API_KEY`   | API key de Google Maps para la prospección (`/maps`)                                                 |
| `NUXT_PUBLIC_USE_CLAIM_MOCKS`       | `true` sirve reclamaciones e incidencias (incluidos comentarios) desde mocks locales                 |
| `NUXT_PUBLIC_USE_BUDGET_MOCKS`      | `true` sirve catálogo, categorías y listado/detalle de presupuestos desde mocks (por defecto `true`) |

### Mocks

Mientras el backend no expone algunos endpoints, el frontend usa mocks conmutables por variable de entorno. Viven en `infra/mock/` de cada módulo (`claims`, `budgets`) y se eligen dentro del repositorio, de modo que la UI no cambia al pasar al backend real. Hoy el formulario de presupuestos **no persiste** el presupuesto (`POST /budgets` pendiente).

## 📁 Arquitectura

Cada funcionalidad vive en `app/modules/<modulo>/` con tres capas: `domain/` (tipos y mappers), `infra/` (DTOs, commands, queries, paths, repositorios, mocks) y `ui/` (componentes, composables y textos i18n). Las páginas en `app/pages/` solo componen componentes de los módulos.

```
app/
├── layouts/          # auth, claim (público) y dashboard
├── middleware/       # auth.global.ts (sesión) y role.ts (roles)
├── modules/          # ai, auth, budgets, claims, clients, commercial-management,
│                     # maps, products, shared, users
├── pages/            # (auth)/, (dashboard)/, (public)/
└── plugins/api.ts    # $api: inyecta el JWT y gestiona 401/refresh
server/
├── api/auth/         # session, refresh
├── api/ai/           # chat y review-analyzer (Gemini)
└── ai/prompts/
docs/                 # contratos de backend y documentos funcionales
specs/                # especificaciones numeradas (01 a 12) de cada funcionalidad
i18n/                 # configuración de i18n
```

Las reglas detalladas de la arquitectura (patrones de dominio, repositorios y composables) están en [`AGENTS.md`](./AGENTS.md).

## 📚 Documentación

| Documento                                                                                  | Contenido                                                                                             |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| [`docs/claims-flujo-funcional.md`](./docs/claims-flujo-funcional.md)                       | Flujo funcional de reclamaciones e incidencias (público y panel), ciclo de vida, comentarios internos |
| [`docs/claims-endpoints.md`](./docs/claims-endpoints.md)                                   | Contrato de endpoints del flujo público de reclamaciones                                              |
| [`docs/claims-incidents-endpoints.md`](./docs/claims-incidents-endpoints.md)               | Contrato de endpoints del panel de incidencias                                                        |
| [`docs/claims-incidents-comments-backend.md`](./docs/claims-incidents-comments-backend.md) | Cambios de contrato para los comentarios internos de incidencias                                      |
| [`docs/budgets-flujo-funcional.md`](./docs/budgets-flujo-funcional.md)                     | Flujo funcional y reglas de negocio de presupuestos                                                   |
| [`docs/budgets-endpoints.md`](./docs/budgets-endpoints.md)                                 | Contrato de endpoints de presupuestos y catálogo                                                      |

Si un documento funcional y un contrato de endpoints discrepan en payloads o parámetros, manda el contrato.

### Flujo de trabajo con specs

Cada funcionalidad se define en `specs/NN-nombre.md` y se implementa en una rama `spec-NN-...` con un commit `feat(<modulo>): ... (SPEC NN)`. **Toda spec debe incluir un paso y un criterio de aceptación para actualizar el documento `docs/*-flujo-funcional.md` que corresponda.**

## 🎯 Scripts

```bash
pnpm dev          # servidor de desarrollo (usa .env.local)
pnpm build        # build de producción (.output/)
pnpm generate     # sitio estático
pnpm preview      # vista previa del build
pnpm lint         # ESLint
pnpm lint:fix     # ESLint con autocorrección
pnpm format       # comprobar formato con Prettier
pnpm format:fix   # formatear con Prettier
```

## 🔐 Autenticación

Login contra el backend externo, sesión en cookie HTTP-only cifrada y refresh automático (`server/api/auth/refresh.post.ts`). El plugin `$api` añade el token a cada petición.

```typescript
const { user, loggedIn, isAdmin, isCommercial, hasRole, login, logout } = useAuth()

const { $api } = useNuxtApp() // el token se añade automáticamente
```

En el código de módulos, las llamadas HTTP van siempre dentro de un repositorio (`infra/`), nunca directamente desde componentes.

## 🚢 Despliegue

Configura `NUXT_PUBLIC_API_BASE`, `NUXT_APP_SECRET`, `NUXT_GOOGLE_GENERATIVE_AI_API_KEY` y `NUXT_PUBLIC_GOOGLE_MAPS_API_KEY` en el entorno de producción, y desactiva los mocks (`NUXT_PUBLIC_USE_CLAIM_MOCKS=false`, `NUXT_PUBLIC_USE_BUDGET_MOCKS=false`) cuando el backend exponga los endpoints correspondientes. HTTPS es obligatorio para las cookies seguras.

```bash
pnpm build
```

> No subas `.env.local` al repositorio ni compartas las claves.
