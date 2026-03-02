# Coding Conventions

**Analysis Date:** 2026-02-18

## Naming Patterns

**Files:**

- Vue components: PascalCase (e.g., `PlaceInfoSummary.vue`, `MapsView.vue`)
- Composables: camelCase with `use` prefix (e.g., `useMaps.ts`, `useAuth.ts`, `useApi.ts`)
- Domain/business logic: PascalCase (e.g., `PlaceDetail.ts`, `User.ts`, `Session.ts`)
- Infrastructure/DTO files: camelCase or PascalCase (e.g., `mapsRepository.ts`, `PlaceDetailDto.ts`)
- API path files: camelCase (e.g., `mapsApiPaths.ts`, `authApiPaths.ts`)
- Command/Query files: PascalCase (e.g., `loginCommand.ts`, `CreateUserCommand.ts`)
- Server API routes: kebab-case with method suffix (e.g., `chat.post.ts`, `refresh.post.ts`, `fetch-me.get.ts`)
- Index barrel files: `index.ts` for exports

**Functions:**

- camelCase for all functions (e.g., `buildPlaceDetail`, `buildUser`, `formatDate`)
- Constructor/factory functions: camelCase (e.g., `mapsRepository()`, `authRepository()`)
- Composables return objects with camelCase methods

**Variables:**

- Local variables: camelCase (e.g., `center`, `prospects`, `selectedPlace`, `loading`)
- Constants: camelCase or UPPER_SNAKE_CASE for exported constants (e.g., `MAPS_API_PATHS = Object.freeze({...})`)
- Ref/reactive state: camelCase (e.g., `const selectedPlace = ref<PlaceDetail | null>(null)`)

**Types:**

- Exported types/interfaces: PascalCase (e.g., `Place`, `PlaceDetail`, `User`, `Session`)
- DTO types: PascalCase with Dto suffix (e.g., `NearbyPlaceDto`, `PlaceDetailDto`, `UserDto`)
- Command types: PascalCase with Command suffix (e.g., `LoginCommand`, `CreateUserCommand`)

## Code Style

**Formatting:**

- Prettier configured with:
  - `semi: false` - No semicolons
  - `singleQuote: true` - Single quotes for strings
  - `tabWidth: 2` - 2-space indentation
  - `trailingComma: 'none'` - No trailing commas
  - `printWidth: 100` - Lines wrap at 100 characters
  - `useTabs: false` - Spaces only
- Config file: `.prettierrc`

**Linting:**

- ESLint with Nuxt preset (`@nuxt/eslint`)
- Prettier integration via `eslint-plugin-prettier`
- Config file: `eslint.config.mjs`
- Run `npm run lint` to check, `npm run lint:fix` to auto-fix
- Run `npm run format` to check formatting, `npm run format:fix` to auto-format

## Import Organization

**Order:**

1. External packages (`vue`, `nuxt`, third-party libraries)
2. Internal modules with `~/` aliases
3. Relative imports (for same-module access)

**Path Aliases:**

- `~` points to project root
- Used in imports: `import { mapsRepository } from '~/modules/maps/infra'`
- TypeScript configured in `.nuxt/tsconfig.*.json`

**Patterns:**

- Barrel exports via `index.ts` files in domain/infra directories
- Example: `app/modules/maps/domain/index.ts` exports `Place`, `PlaceDetail`
- Import from barrel: `import type { Place, PlaceDetail } from "~/modules/maps/domain"`

## Error Handling

**Patterns:**

- Custom `Error` type defined in `app/modules/shared/infra/Error.ts`:
  ```typescript
  export type Error = {
    statusCode: number
    timestamp: string
    path: string
    method: string
    message: string
    errorCode: string
  }
  ```
- API errors caught as `FetchError<Error>` from `ofetch`
- Error handling in composables:
  ```typescript
  try {
    // operation
  } catch (err) {
    const error = err as FetchError<Error>
    showError(error.data?.errorCode || '')
  }
  ```
- Toast notifications for user-facing errors via `useErrorToast()` composable
- Server endpoints throw errors with `createError()`: `throw createError({ statusCode: 400, statusMessage: 'message' })`

## Logging

**Framework:** Native `console` object only - no logging framework detected

**Patterns:**

- Logging not heavily used in analyzed code
- Error reporting handled through toast notifications and error types

## Comments

**When to Comment:**

- Minimal comments observed - code is self-documenting
- Comments used for clarification of non-obvious logic
- No JSDoc patterns detected in analyzed files

## Function Design

**Size:** Functions kept small and focused (most under 30 lines)

**Parameters:**

- Destructured props in Vue components with `defineProps<T>()`
- Typed function parameters (no `any` unless necessary)
- Options objects for API calls (e.g., `{ method: 'GET', query: {...} }`)

**Return Values:**

- Explicit return types on all functions
- Generic types used: `async <T = any>(request, options): Promise<T>`
- Factory functions return objects: `const mapsRepository = () => ({ getNearbyPlaces, getPlaceDetail })`

## Module Design

**Exports:**

- Named exports preferred
- Type exports with `export type` keyword
- Barrel files (`index.ts`) re-export grouped functionality

**Examples:**

- `app/modules/maps/domain/index.ts`:
  ```typescript
  export * from './Place'
  export * from './PlaceDetail'
  export * from './MapLocation'
  ```
- `app/modules/auth/infra/command/index.ts`:
  ```typescript
  export type { LoginCommand } from './loginCommand'
  ```

**Barrel Files:** Used in `domain/`, `infra/`, and `command/` directories for cleaner imports

## Vue Conventions

**Script Setup:**

- All Vue files use `<script setup lang="ts">` pattern
- Props defined with `defineProps<T>()`
- Emits defined with `defineEmits<T>()`
- Composables imported directly (auto-imported from `~/modules/**/composables/**`)
- Nuxt auto-imports: `useRoute()`, `useRouter()`, `useRuntimeConfig()`, `useI18n()`, `useToast()`

**Template:**

- No v-if without keying when lists involved
- Event emits via `@click="emit('eventName', value)"`
- Class bindings use computed properties and conditional classes
- i18n for text: `{{ t('namespace.key') }}`

**Composables:**

- Return object with typed properties and methods
- Use `ref()`, `computed()` for reactive state
- Example pattern:

  ```typescript
  export const useMaps = () => {
    const prospects = ref<Place[]>([])
    const loading = ref(false)

    const searchPlaces = async () => {
      /* ... */
    }

    return { prospects, loading, searchPlaces }
  }
  ```

## Architecture Layers

**File Structure by Module:**

- `domain/` - Type definitions and domain logic (entities, value objects)
- `infra/` - Infrastructure (repositories, DTOs, API paths, commands)
- `ui/` - Vue components and composables for presentation

**Data Flow:**

- Components consume composables (`useAuth`, `useMaps`)
- Composables call repositories (`mapsRepository()`, `authRepository()`)
- Repositories use DTO builders to map API responses to domain types
- Example: API response → DTO → buildPlace() → Place → composable → component

**Type Safety:**

- Strict TypeScript throughout
- DTO types separate from domain types
- Builder functions transform DTOs to domain models
- Generic types used for API calls: `<T>(url: string, options): Promise<T>`

## API Integration

**Base URL:** Configured via `useRuntimeConfig().public.apiBase`

**API Plugin:** Centralized in `app/plugins/api.ts`

- Creates `$fetch` instance with auth token injection
- Handles 401 token refresh automatically
- Provides `$api` plugin accessible via `useNuxtApp().$api`
- Used in repositories and server endpoints

**Paths:** API paths defined in infrastructure files

- `app/modules/maps/infra/mapsApiPaths.ts`: `export const MAPS_API_PATHS = Object.freeze({ NEARBY: '...', PLACE_DETAIL: '...' })`

---

_Convention analysis: 2026-02-18_
