# Codebase Structure

**Analysis Date:** 2026-02-18

## Directory Layout

```
fe-nicolasyvalero/
├── app/                           # Nuxt application root
│   ├── assets/                    # Static assets and styles
│   │   └── css/main.css           # Global Tailwind CSS entry
│   ├── components/                # Top-level auto-registered components
│   │   ├── ai/                    # AI-related components (47 subdirs)
│   │   └── ui/                    # UI components (26 subdirs)
│   ├── layouts/                   # Page layout templates
│   │   ├── auth.vue               # Minimal layout for auth pages
│   │   └── dashboard.vue          # Main layout with sidebar/header
│   ├── middleware/                # Route guards and interceptors
│   │   ├── auth.global.ts         # Global auth redirect middleware
│   │   └── role.ts                # Role-based access control
│   ├── modules/                   # Feature modules (domain-driven)
│   │   ├── ai/                    # AI chat and analysis
│   │   ├── auth/                  # Authentication
│   │   ├── maps/                  # Maps and place search
│   │   ├── shared/                # Shared utilities and components
│   │   └── users/                 # User management
│   ├── pages/                     # File-based routing (Nuxt)
│   │   ├── (auth)/                # Auth route group
│   │   │   └── login.vue          # Login page
│   │   └── (dashboard)/           # Dashboard route group
│   │       ├── index.vue          # Dashboard home
│   │       ├── ai-chat.vue        # AI chat page
│   │       ├── users.vue          # User management page
│   │       └── maps/              # Maps sub-routes
│   │           ├── index.vue      # Maps list/search
│   │           └── [id].vue       # Place detail page
│   ├── plugins/                   # Nuxt plugins
│   │   └── api.ts                 # API client with auth interceptors
│   ├── types/                     # Global TypeScript types
│   └── lib/                       # Legacy/misc utilities (mostly empty)
├── i18n/                          # Internationalization
│   └── locales/                   # Translation files
├── server/                        # Nitro server routes
│   └── api/                       # API endpoints
│       ├── ai/                    # AI endpoints
│       │   ├── chat.post.ts       # Stream AI chat responses
│       │   └── review-analyzer.post.ts  # AI review analysis
│       └── auth/                  # Auth endpoints
│           ├── session.post.ts    # Store session in cookie
│           └── refresh.post.ts    # Refresh access token
├── public/                        # Static files served directly
├── nuxt.config.ts                 # Nuxt configuration
├── package.json                   # Dependencies and scripts
├── eslint.config.mjs              # ESLint configuration
├── .prettierrc                    # Prettier code formatter config
├── .env.example                   # Example environment variables
├── .env.local                     # Local environment (git-ignored)
└── pnpm-lock.yaml                 # Lockfile for pnpm
```

## Directory Purposes

**`app/`**

- Purpose: Nuxt application code (views, components, logic)
- Contains: Pages, layouts, components, modules, plugins, middleware
- Entry point: Framework reads this directory

**`app/assets/css/`**

- Purpose: Global stylesheets
- Contains: `main.css` with Tailwind directives
- Key files: `app/assets/css/main.css` - Global styles

**`app/components/`**

- Purpose: Auto-registered Vue components (global availability)
- Contains: `ai/` (47 subdirectories for AI features), `ui/` (26 UI component subdirs)
- Note: Components in subdirectories are registered as `<Ai...>`, `<Ui...>` (PascalCase from path)

**`app/layouts/`**

- Purpose: Reusable page layout templates
- Contains: `auth.vue` (login layout), `dashboard.vue` (main layout)
- Usage: Pages specify layout via `definePageMeta({ layout: 'dashboard' })`

**`app/middleware/`**

- Purpose: Route guards and request interceptors
- Contains: `auth.global.ts` (applies to all routes), `role.ts` (role checks)
- Naming: `.global.ts` suffix makes middleware apply globally

**`app/modules/`**

- Purpose: Feature modules organized by business domain
- Structure per module:
  - `domain/` - Entity types and builders
  - `infra/` - Repository, DTOs, API paths, commands, queries
  - `ui/` - Components, composables, translations
- Key modules:
  - `maps/` - Place search, detail, review functionality
  - `auth/` - Login, session, token management
  - `users/` - User CRUD operations
  - `shared/` - Cross-cutting utilities (error types, UI components, helpers)
  - `ai/` - Chat and AI features

**`app/modules/maps/`**

- Purpose: Maps and location search functionality
- Structure:
  - `domain/` - `Place.ts`, `PlaceDetail.ts`, `MapLocation.ts`
  - `infra/` - `mapsRepository.ts`, DTOs, API paths, queries
  - `ui/` - `MapsProspection.client.vue`, `MapsView.vue`, `MapsFilters.vue`, `useMaps.ts`

**`app/modules/auth/`**

- Purpose: Authentication and session management
- Structure:
  - `domain/` - `Session.ts`, user/role types
  - `infra/` - `authRepository.ts`, DTOs, commands, API paths
  - `ui/` - `AuthLoginForm.vue`, `useAuth.ts`

**`app/modules/users/`**

- Purpose: User CRUD and management
- Structure:
  - `domain/` - `User.ts`, `Users.ts`, `UserRole.ts`
  - `infra/` - `usersRepository.ts`, DTOs, commands, queries
  - `ui/` - `UsersTable.vue`, `UsersAddModal.vue`, `useUsers.ts`

**`app/modules/shared/`**

- Purpose: Cross-module shared code
- Contains:
  - `infra/` - `Error.ts` (error type definition)
  - `ui/` - `DashboardSideBar.vue`, `DashboardSubMenu.vue`, `CompanyLogo.vue`
  - `utils/` - Helper functions (`date.ts`)

**`app/modules/ai/`**

- Purpose: AI chat and analysis features
- Contains:
  - `ui/` - `AiChat.vue`, `AiConversation.vue`, `AiMessage.vue`, `AiPromptInput.vue`
  - Composables and components for chat interaction

**`app/pages/`**

- Purpose: Page components (file-based routing)
- Structure: Route hierarchy from file paths
- Group syntax: `(auth)`, `(dashboard)` for layout groups without affecting URLs
- Dynamic routes: `[id].vue` for parameterized pages
- Key pages:
  - `(auth)/login.vue` - Login form page
  - `(dashboard)/index.vue` - Dashboard home
  - `(dashboard)/maps/index.vue` - Maps list and search
  - `(dashboard)/maps/[id].vue` - Individual place detail
  - `(dashboard)/users.vue` - User management table
  - `(dashboard)/ai-chat.vue` - AI conversation interface

**`app/plugins/`**

- Purpose: Nuxt plugins for global functionality
- Key files:
  - `api.ts` - API client creation with auth token injection and 401 refresh logic

**`i18n/`**

- Purpose: Internationalization (i18n) configuration
- Contains: `locales/` directory with translation files
- Usage: Components call `const { t } = useI18n()` then `t('key.path')`

**`server/api/`**

- Purpose: Backend API endpoints (Nitro server)
- Structure: Organized by feature, mirrors frontend module structure
- Routing: File paths become route paths
- Key endpoints:
  - `auth/session.post.ts` - POST `/api/auth/session` (store session)
  - `auth/refresh.post.ts` - POST `/api/auth/refresh` (refresh token)
  - `ai/chat.post.ts` - POST `/api/ai/chat` (stream AI responses)
  - `ai/review-analyzer.post.ts` - POST `/api/ai/review-analyzer` (analyze reviews)

**`public/`**

- Purpose: Static files served at root (images, favicon, etc.)
- Access: Files available at `/<filename>`

## Key File Locations

**Entry Points:**

- `nuxt.config.ts` - Framework configuration, module registration, runtime config
- `app/layouts/dashboard.vue` - Main application shell (header, sidebar)
- `app/pages/(dashboard)/index.vue` - Dashboard home page
- `app/pages/(auth)/login.vue` - Authentication entry point

**Configuration:**

- `nuxt.config.ts` - Nuxt setup (modules, imports, CSS, i18n)
- `.env.example` - Environment variable template
- `.env.local` - Local overrides (never committed)
- `eslint.config.mjs` - ESLint rules
- `.prettierrc` - Code formatter rules
- `package.json` - Dependencies and scripts

**Core Logic (Maps Module):**

- `app/modules/maps/domain/Place.ts` - Place entity and builder
- `app/modules/maps/infra/mapsRepository.ts` - API repository
- `app/modules/maps/ui/composables/useMaps.ts` - State and logic
- `app/modules/maps/ui/components/MapsProspection.client.vue` - Main UI component

**Core Logic (Auth Module):**

- `app/modules/auth/domain/Session.ts` - Session entity
- `app/modules/auth/infra/authRepository.ts` - Login API calls
- `app/modules/auth/ui/composables/useAuth.ts` - Auth state
- `app/modules/auth/ui/components/AuthLoginForm.vue` - Login form

**Core Logic (Users Module):**

- `app/modules/users/domain/User.ts` - User entity
- `app/modules/users/infra/usersRepository.ts` - CRUD API calls
- `app/modules/users/ui/composables/useUsers.ts` - User list state
- `app/modules/users/ui/components/UsersTable.vue` - User table

**Core Logic (AI Module):**

- `app/modules/ai/ui/components/AiChat.vue` - Chat interface
- `server/api/ai/chat.post.ts` - Chat streaming endpoint

**API Client:**

- `app/plugins/api.ts` - Centralized HTTP client with auth interceptors

**Middleware & Guards:**

- `app/middleware/auth.global.ts` - Authentication redirect middleware
- `app/middleware/role.ts` - Role-based access control

**Shared Utilities:**

- `app/modules/shared/infra/Error.ts` - Error type definition
- `app/modules/shared/utils/date.ts` - Date formatting helpers

**Styling:**

- `app/assets/css/main.css` - Global Tailwind CSS

## Naming Conventions

**Files:**

- **Vue components:** PascalCase, `.vue` extension
  - Example: `MapsProspection.client.vue`, `AuthLoginForm.vue`
  - `.client` suffix: Component that renders only on client (no SSR)

- **TypeScript/JavaScript:** camelCase, `.ts` extension
  - Composables: `use*` prefix (e.g., `useMaps.ts`, `useAuth.ts`)
  - Repositories: `*Repository.ts` (e.g., `mapsRepository.ts`)
  - DTOs: `*Dto.ts` (e.g., `PlaceDetailDto.ts`, `UserDto.ts`)
  - Types/Interfaces: Named descriptively (e.g., `Place.ts`, `User.ts`)
  - API path constants: `*ApiPaths.ts` (e.g., `mapsApiPaths.ts`)

- **Translation files:** `*.es.ts` (e.g., `auth.es.ts`) - Spanish translations

**Directories:**

- **Module directories:** kebab-case or lowercase (e.g., `maps`, `auth`, `users`)
- **Grouped routes:** parentheses notation `(group-name)` (e.g., `(auth)`, `(dashboard)`)
- **Dynamic route params:** square brackets `[paramName]` (e.g., `[id].vue`)

**TypeScript Types:**

- **Interfaces/Types:** PascalCase
  - Example: `Place`, `User`, `Session`, `PlaceDetail`, `UserRole`

- **Variables/Functions:** camelCase
  - Example: `searchQuery`, `buildPlaces()`, `getNearbyPlaces()`

**Composables:**

- Naming: `use*` prefix (Vue composition API convention)
- Export: Named exports as object with state and methods
- Example: `useMaps()` returns `{ center, zoom, searchProspects, ... }`

## Where to Add New Code

**New Feature:**

1. Create module directory: `app/modules/featureName/`
2. Add layers:
   - `domain/` - Core types and builders
   - `infra/` - Repositories and DTOs
   - `ui/` - Components and composables
3. Create pages: `app/pages/(dashboard)/featureName.vue` or similar
4. Create API endpoints: `server/api/featureName/*.ts`

**New Component/Module within existing feature:**

1. Component: Add to `app/modules/featureName/ui/components/ComponentName.vue`
2. Composable: Add to `app/modules/featureName/ui/composables/useComponentName.ts`
3. Auto-registration: If in `components/` dir, use namespace prefix

**Utilities and Helpers:**

- Shared across modules: `app/modules/shared/utils/`
- Feature-specific: `app/modules/featureName/ui/` or `infra/`

**Pages:**

- Dashboard pages: `app/pages/(dashboard)/pageName.vue`
- Auth pages: `app/pages/(auth)/pageName.vue`
- Dynamic route: `app/pages/(dashboard)/[id].vue` for single param
- Nested routes: `app/pages/(dashboard)/nested/page.vue`

**API Endpoints:**

- File-based routing: `server/api/path/to/endpoint.{get,post,put,delete}.ts`
- Methods determined by file suffix (`.get.ts`, `.post.ts`, etc.)
- Route = file path (e.g., `server/api/ai/chat.post.ts` → POST `/api/ai/chat`)

**Middleware:**

- Global: `app/middleware/name.global.ts` (applies to all routes)
- Route-specific: `app/middleware/name.ts` (apply via `definePageMeta({ middleware: 'name' })`)

## Special Directories

**`app/lib/`**

- Purpose: Legacy or miscellaneous utilities
- Status: Mostly empty; prefer `app/modules/shared/` for new shared code

**`app/types/`**

- Purpose: Global TypeScript types
- Usage: Define app-wide types here
- Note: Module-specific types stay in their respective modules

**`.nuxt/`**

- Purpose: Generated Nuxt build artifacts
- Generated: Yes (ignored in git)
- Committed: No

**`.output/`**

- Purpose: Build output and server artifacts
- Generated: Yes (ignored in git)
- Committed: No

**`node_modules/`**

- Purpose: Installed npm packages
- Generated: Yes (by pnpm)
- Committed: No

**`public/`**

- Purpose: Static assets served at root
- Generated: No (manually added)
- Committed: Yes (most files)
- Access: `/<filename>` in HTML

**`i18n/locales/`**

- Purpose: Translation files by language
- Generated: No (manually edited)
- Committed: Yes
- Format: JSON or TS export objects

## Import Path Aliases

**Configured in `nuxt.config.ts`:**

- `~` or `@` - Project root (`/`)
- Used for: Absolute imports like `import { useMaps } from '~/modules/maps/ui/composables/useMaps'`
- Benefit: No relative path confusion (`../../../`)

**Component auto-registration:**

- Path: `~/modules` pattern `**/components/**/*.vue`
- Registration: Components available globally without imports
- Example: `MapsProspection.vue` available as `<MapsProspection />`

**Composable auto-import:**

- Path: `~/modules/**/composables/**`, `~/app/composables`
- Auto-available: Can use `useMaps()` without explicit import
- Source: Configured in `nuxt.config.ts` imports section

## Code Organization by Feature

All features follow this standard structure:

```
app/modules/featureName/
├── domain/
│   ├── Entity.ts              # Type definition + builder
│   └── index.ts               # Barrel export
├── infra/
│   ├── featureRepository.ts    # API repository
│   ├── dto/
│   │   ├── SomeDto.ts
│   │   └── index.ts
│   ├── command/                # POST/PUT command objects (optional)
│   ├── queries/                # GET query params (optional)
│   ├── featureApiPaths.ts     # API endpoint paths
│   └── index.ts               # Barrel export
└── ui/
    ├── components/
    │   ├── Component1.vue
    │   └── Component2.vue
    ├── composables/
    │   └── useFeature.ts
    ├── feature.es.ts           # Spanish translations
    └── components.es.ts        # Barrel export (optional)
```

This consistent structure makes navigation and scaling predictable.
