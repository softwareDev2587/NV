# Architecture

**Analysis Date:** 2026-02-18

## Pattern Overview

**Overall:** Modular Feature-Based Architecture with Domain-Driven Design (DDD) and Repository Pattern

**Key Characteristics:**

- Feature modules organize code by business domain (auth, maps, users, ai)
- Strict separation of concerns: domain, infrastructure, and UI layers per module
- Repository pattern abstracts API communication from components
- Composables encapsulate reusable state and logic for Vue components
- Plugin-based API client with interceptors for auth token refresh

## Layers

**Domain Layer:**

- Purpose: Define core business entities and transformation logic
- Location: `app/modules/*/domain/`
- Contains: TypeScript interfaces, entity builders (e.g., `buildPlaces`, `buildUser`)
- Depends on: Nothing (pure business logic)
- Used by: Infrastructure and UI layers

Example: `app/modules/maps/domain/Place.ts` defines the `Place` interface and `buildPlaces()` function to transform DTOs into domain entities.

**Infrastructure Layer:**

- Purpose: Handle API communication, data transformation, and external service integration
- Location: `app/modules/*/infra/`
- Contains: Repositories, DTOs, API paths, queries, commands
- Depends on: Domain layer (for building entities)
- Used by: UI composables

Example: `app/modules/maps/infra/mapsRepository.ts` creates a repository with methods that call the API via `$api` and use domain builders to return typed entities.

**UI Layer:**

- Purpose: Present data to users and handle user interactions
- Location: `app/modules/*/ui/` and top-level `app/components/`
- Contains: Vue components, composables, view-specific utilities
- Depends on: Infrastructure (repositories), domain (types)
- Used by: Pages and layouts

Example: `app/modules/maps/ui/composables/useMaps.ts` manages map state and search logic, using the maps repository internally.

**Presentation Layer:**

- Purpose: Page-level organization and routing
- Location: `app/pages/`
- Contains: Vue page components (use file-based routing via Nuxt)
- Depends on: UI layer composables and components
- Used by: Router and layouts

**Cross-Cutting Layers:**

- Purpose: Shared concerns across all modules
- Location: `app/plugins/`, `app/middleware/`, `app/modules/shared/`
- Contains: API client plugin, global middleware, shared components, utilities
- Depends on: None (foundational)
- Used by: All layers

## Data Flow

**Search Places Flow (Maps Module):**

1. User inputs search query in `MapsFilters.vue` component
2. Component calls `searchProspects()` from `useMaps()` composable
3. Composable optionally geocodes address via Google Maps API (browser-side)
4. Composable calls `repository.getNearbyPlaces(lat, lng, radius)`
5. Repository makes GET request to backend via `$api` plugin (`/api/nearby` equivalent)
6. Backend returns `NearbyPlacesResponseDto`
7. Repository calls `buildPlaces()` domain function to transform DTO → `Place[]`
8. Composable updates reactive `prospects` ref
9. `MapsProspectList.vue` and `MapsView.vue` re-render with new data

**Authentication Flow:**

1. User submits login form in `AuthLoginForm.vue`
2. Form calls `useAuth()` composable which calls `authRepository().login(credentials)`
3. Repository POSTs credentials to `/api/auth/login` via `$api` plugin (backend service)
4. Backend returns `SessionDto` with user and tokens
5. Repository calls `buildSession()` to transform to domain `Session`
6. Composable stores response and calls `/api/auth/session` endpoint (server-side)
7. `nuxt-auth-utils` stores session in secure cookie
8. Composable calls `fetchSession()` to populate `useUserSession()` composable
9. Global auth middleware `auth.global.ts` verifies `loggedIn` state
10. Router redirects to `/` dashboard

**AI Chat Flow:**

1. User types message in `AiChat.vue` component
2. Component calls `chat.sendMessage({ text })` (from `@ai-sdk/vue` library)
3. Message is sent to `/api/ai/chat` endpoint (server-side)
4. Endpoint uses `createGoogleGenerativeAI()` to call Google's Gemini API
5. Response streams back as `UIMessage[]` via `streamText()`
6. `AiChat.vue` displays streamed content with markdown rendering

**State Management:**

- Reactive state stored in composables using `ref()` and `computed()`
- Route state synchronized via query parameters (maps module uses `route.query`)
- Session state managed by `nuxt-auth-utils` plugin and `useUserSession()` composable
- No centralized state store; composables are the source of truth

## Key Abstractions

**Repository Pattern:**

- Purpose: Abstract backend API calls and data transformation
- Examples: `app/modules/maps/infra/mapsRepository.ts`, `app/modules/users/infra/usersRepository.ts`
- Pattern: Factory function returns object with typed methods (e.g., `getNearbyPlaces()`, `getUsers()`)
- Benefit: Easy to mock, swap implementations, or add caching

**Composables:**

- Purpose: Encapsulate reusable component logic (state, computed properties, methods)
- Examples: `useMaps()`, `useAuth()`, `useUsers()`
- Pattern: Returns object with reactive state and methods
- Benefit: Logic reuse across components, testability, separation of concerns

**Domain Builders:**

- Purpose: Transform API DTOs into domain entities with business logic
- Examples: `buildPlaces()`, `buildUser()`, `buildSession()`
- Pattern: Pure function that maps DTO properties to entity structure
- Benefit: Centralized transformation, type safety, single source of truth

**API Client Plugin:**

- Purpose: Centralized HTTP requests with auth interceptors and token refresh
- Location: `app/plugins/api.ts`
- Pattern: Nuxt plugin injecting `$api` function for typed requests
- Features: Bearer token injection, 401 retry with refresh, session expiration handling

**Module Barrel Files:**

- Purpose: Control exports from module layers
- Examples: `app/modules/auth/ui/auth.es.ts` (translation strings)
- Pattern: Re-export key types and functions for easy imports

## Entry Points

**Client-Side:**

- Location: `nuxt.config.ts` (framework configuration)
- Triggers: Application startup
- Responsibilities: Module loading, components registration, i18n setup, runtime config

**Pages:**

- Location: `app/pages/`
- Triggers: Route navigation
- Responsibilities: Page-specific layout selection, composition of modules

Key pages:

- `app/pages/(auth)/login.vue` - Authentication entry point
- `app/pages/(dashboard)/maps/index.vue` - Maps module UI
- `app/pages/(dashboard)/maps/[id].vue` - Place detail view (dynamic route)
- `app/pages/(dashboard)/users.vue` - User management
- `app/pages/(dashboard)/ai-chat.vue` - AI conversation

**Server-Side API:**

- Location: `server/api/` (Nitro server routes)
- Triggers: HTTP requests from client
- Responsibilities: API endpoint handlers

Key endpoints:

- `server/api/auth/session.post.ts` - Store session in secure cookie
- `server/api/auth/refresh.post.ts` - Refresh access token
- `server/api/ai/chat.post.ts` - Stream AI chat responses
- `server/api/ai/review-analyzer.post.ts` - AI review analysis
- `server/api/fetch-me.get.ts` - Get current user

**Layouts:**

- Location: `app/layouts/`
- Triggers: Page mounting via `definePageMeta({ layout: 'name' })`
- Responsibilities: Template structure, navigation shell

Key layouts:

- `app/layouts/auth.vue` - Minimal auth page layout
- `app/layouts/dashboard.vue` - Main dashboard with sidebar and header

**Middleware:**

- Location: `app/middleware/`
- Triggers: Route transitions
- Responsibilities: Route guards and permission checks

Key middleware:

- `app/middleware/auth.global.ts` - Global auth guard (redirects to `/login` if not authenticated)
- `app/middleware/role.ts` - Role-based access control

## Error Handling

**Strategy:** Centralized error type with consistent structure

**Error Type:**

- Location: `app/modules/shared/infra/Error.ts`
- Structure: `{ statusCode, timestamp, path, method, message, errorCode }`
- Backend standardizes errors to this format

**Patterns:**

1. **API Layer** - `app/plugins/api.ts`:
   - Catches 401 responses and attempts token refresh
   - Falls back to session expiration if refresh fails
   - Re-throws other errors to consumers

2. **Repository Layer** - e.g., `app/modules/maps/infra/mapsRepository.ts`:
   - Wraps API calls in try-catch blocks
   - Logs errors to console for debugging
   - Lets errors propagate to composables

3. **Composable Layer** - e.g., `app/modules/maps/ui/composables/useMaps.ts`:
   - Wraps repository calls in try-catch
   - Shows toast notifications via `useToast()` for user-facing errors
   - Updates loading state in finally blocks

4. **Component Layer** - e.g., `app/modules/auth/ui/components/AuthLoginForm.vue`:
   - Catches FetchError and extracts error code
   - Shows error toast via `useErrorToast()` composable
   - Falls back to generic error message if code unknown

5. **Server-Side** - e.g., `server/api/ai/chat.post.ts`:
   - Validates input with early throws
   - Uses `createError()` for HTTP error responses
   - Runtime config validation with descriptive messages

## Cross-Cutting Concerns

**Authentication:**

- Managed by `nuxt-auth-utils` module
- Session stored in secure HTTP-only cookies
- Bearer token in Authorization header added by `app/plugins/api.ts`
- Session refresh via `/api/auth/refresh` endpoint on 401

**Logging:**

- Client-side: `console.log()`, `console.error()` in composables and repositories
- Server-side: Errors logged via Nitro handlers
- No centralized logging service (suitable for dev/small team)

**Validation:**

- Client-side: Form validation in components (Vue 3 composition API)
- Server-side: Runtime config checks (e.g., missing API keys)
- Type safety via TypeScript interfaces and Zod (used in some DTOs)

**i18n (Internationalization):**

- Framework: `@nuxtjs/i18n`
- Translation files: `i18n/locales/` (Spanish and potentially other languages)
- Usage: `const { t } = useI18n()` then `t('key.path')`
- Module translations: e.g., `app/modules/auth/ui/auth.es.ts` for auth strings

**State Persistence:**

- Session: HTTP-only cookies via `nuxt-auth-utils`
- Map view: URL query parameters (lat, lng, radius, q) managed by `useMaps()` composable
- User input: Component-level refs (not persisted)

**API Configuration:**

- Base URL: `config.public.apiBase` from runtime config
- Google Maps API: `config.public.googleMapsApiKey` from runtime config
- Google AI API: `config.googleGenerativeAiApiKey` from runtime config (server-side only)
- Configured via `nuxt.config.ts` runtimeConfig section
