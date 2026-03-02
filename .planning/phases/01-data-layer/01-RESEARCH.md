# Research: Phase 1 — Data Layer

**Phase goal:** The blacklist data layer is complete and testable — types, DTOs, repository, and composable are wired to the real API endpoints.

**Requirements in scope:** INFRA-01, INFRA-02, INFRA-03, INFRA-04, INFRA-05, COMP-01, COMP-02, COMP-03, COMP-04, COMP-05, COMP-06

---

## 1. Module Location and File Layout

The blacklist lives inside the **maps module** (`app/modules/maps/`). The existing module structure is:

```
app/modules/maps/
  domain/
    Place.ts          — interface + buildPlaces()
    PlaceDetail.ts    — interface + buildPlaceDetail()
    MapLocation.ts
    index.ts          — re-exports all domain
  infra/
    mapsApiPaths.ts   — MAPS_API_PATHS frozen object
    mapsRepository.ts — factory function using $api
    dto/
      NearbyPlacesDto.ts
      PlaceDetailDto.ts
      index.ts
    queries/
      index.ts        (currently empty)
    index.ts          — re-exports repository, apiPaths, dto, queries
  ui/
    composables/
      useMaps.ts
    components/
      ...
    maps.es.ts        — Spanish i18n strings
```

New files to create for Phase 1 will follow this exact layout:

```
app/modules/maps/
  domain/
    BlacklistPlace.ts          — NEW: BlacklistPlace interface + buildBlacklistPlace()
    index.ts                   — UPDATE: add export for BlacklistPlace
  infra/
    mapsApiPaths.ts            — UPDATE: add blacklist paths
    blacklistRepository.ts     — NEW: factory function with 4 methods
    dto/
      BlacklistPlaceDto.ts     — NEW: DTO types + paginated response type
      index.ts                 — UPDATE: add export
    queries/
      BlacklistQuery.ts        — NEW: query type
      index.ts                 — UPDATE: add export
    index.ts                   — UPDATE: add blacklistRepository export
  ui/
    composables/
      useBlacklist.ts          — NEW: composable with state + role routing
```

---

## 2. API Endpoints (Already Deployed)

| Operation                          | Method | Path                                                   | Role       |
| ---------------------------------- | ------ | ------------------------------------------------------ | ---------- |
| Get personal blacklist             | GET    | `/api/v1/prospecting-maps/places/blacklist`            | commercial |
| Get global blacklist               | GET    | `/api/v1/prospecting-maps/places/blacklist/global`     | admin      |
| Add/remove from personal blacklist | PUT    | `/api/v1/prospecting-maps/place/{id}/blacklist`        | commercial |
| Add/remove from global blacklist   | PUT    | `/api/v1/prospecting-maps/place/{id}/blacklist/global` | admin      |

**Important:** The `$api` plugin already strips the `/api/v1` prefix — compare `MAPS_API_PATHS.NEARBY = '/prospecting-maps/nearby'` with the full path `/api/v1/prospecting-maps/nearby`. The same stripping applies here.

GET endpoints accept query params: `page`, `limit`, `name`, `type`, `address`, `order`, `orderBy`.

GET response shape:

```json
{
  "pagination": { "total": number, "page": number, "limit": number },
  "items": [
    { "id": string, "name": string, "type": string, "address": string,
      "rating": number, "userRatingCount": number, "createdAt": string }
  ]
}
```

PUT body: `{ "assign": boolean }` — returns 204 No Content.

---

## 3. Patterns to Follow

### 3a. API Paths Object

File: `app/modules/maps/infra/mapsApiPaths.ts`

Current pattern (frozen object, plain strings and function for dynamic segments):

```ts
export const MAPS_API_PATHS = Object.freeze({
  NEARBY: '/prospecting-maps/nearby',
  PLACE_DETAIL: '/prospecting-maps/place',
  PLACE_COMMERCIAL: '/prospecting-maps/place',
  COMMERCIALS: '/users/commercials'
})
```

The PUT endpoints have a dynamic `{id}` segment. The existing pattern for dynamic paths is a plain string prefix and concatenation at the call site (see `mapsRepository.ts` line `${MAPS_API_PATHS.PLACE_DETAIL}/${id}`). The `usersApiPaths.ts` uses a function for dynamic paths:

```ts
changePassword: (id: string) => `/user/${id}/change-password`
```

Either approach is acceptable. The function approach is cleaner for multi-segment dynamic paths. The blacklist PUT paths (`/place/{id}/blacklist` and `/place/{id}/blacklist/global`) should use functions in the api paths object.

**Decision for planning:** Add 4 new entries to `MAPS_API_PATHS`:

```ts
BLACKLIST: '/prospecting-maps/places/blacklist',
BLACKLIST_GLOBAL: '/prospecting-maps/places/blacklist/global',
PLACE_BLACKLIST: (id: string) => `/prospecting-maps/place/${id}/blacklist`,
PLACE_BLACKLIST_GLOBAL: (id: string) => `/prospecting-maps/place/${id}/blacklist/global`,
```

However, note that `Object.freeze` will not prevent adding function values — this is fine as shown by the `usersApiPaths` pattern where function values are used in a plain `const` object.

### 3b. DTO Types

File pattern: `app/modules/maps/infra/dto/BlacklistPlaceDto.ts`

Follow `PlaceDetailDto.ts` / `NearbyPlacesDto.ts` — plain TypeScript types (not interfaces for leaf types, both interfaces and types are used interchangeably in the codebase):

```ts
export type BlacklistPlaceDto = {
  id: string
  name: string
  type: string
  address: string
  rating: number
  userRatingCount: number
  createdAt: string
}

export type BlacklistResponseDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  items: BlacklistPlaceDto[]
}
```

### 3c. Domain Interface + Builder

File pattern: `app/modules/maps/domain/BlacklistPlace.ts`

Follow `PlaceDetail.ts` — export a type and a builder function:

```ts
import type { BlacklistPlaceDto, BlacklistResponseDto } from '../infra/dto'

export type BlacklistPlace = {
  id: string
  name: string
  type: string
  address: string
  rating: number
  userRatingCount: number
  createdAt: Date // convert string → Date in builder
}

export type BlacklistResult = {
  items: BlacklistPlace[]
  pagination: { total: number; page: number; limit: number }
}

export const buildBlacklistPlace = (dto: BlacklistPlaceDto): BlacklistPlace => ({
  id: dto.id,
  name: dto.name,
  type: dto.type,
  address: dto.address,
  rating: dto.rating,
  userRatingCount: dto.userRatingCount,
  createdAt: new Date(dto.createdAt)
})

export const buildBlacklistResult = (dto: BlacklistResponseDto): BlacklistResult => ({
  items: dto.items.map(buildBlacklistPlace),
  pagination: dto.pagination
})
```

**Note:** `createdAt` arrives as a string from the API. Converting it to a `Date` in the builder follows the same pattern as `PlaceDetail.ts` (`publishTime: new Date(review.publishTime)`).

### 3d. Query Type

File: `app/modules/maps/infra/queries/BlacklistQuery.ts`

Follow `UsersQuery.ts`:

```ts
export type BlacklistQuery = {
  page?: number
  limit?: number
  name?: string
  type?: string
  address?: string
  order?: 'ASC' | 'DESC'
  orderBy?: string
}
```

### 3e. Repository Factory

File: `app/modules/maps/infra/blacklistRepository.ts`

Follow `mapsRepository.ts` exactly — factory function, `useNuxtApp()` inside, `$api` plugin:

```ts
import { buildBlacklistResult } from '../domain/BlacklistPlace'
import type { BlacklistResponseDto } from './dto'
import type { BlacklistQuery } from './queries/BlacklistQuery'
import { MAPS_API_PATHS } from './mapsApiPaths'

export const blacklistRepository = () => {
  const { $api } = useNuxtApp()

  return {
    getBlacklist: async (query: BlacklistQuery) => {
      const response = await $api<BlacklistResponseDto>(MAPS_API_PATHS.BLACKLIST, {
        method: 'GET',
        query
      })
      return buildBlacklistResult(response)
    },

    getGlobalBlacklist: async (query: BlacklistQuery) => {
      const response = await $api<BlacklistResponseDto>(MAPS_API_PATHS.BLACKLIST_GLOBAL, {
        method: 'GET',
        query
      })
      return buildBlacklistResult(response)
    },

    assignToBlacklist: async (placeId: string, assign: boolean) => {
      await $api(MAPS_API_PATHS.PLACE_BLACKLIST(placeId), {
        method: 'PUT',
        body: { assign }
      })
    },

    assignToGlobalBlacklist: async (placeId: string, assign: boolean) => {
      await $api(MAPS_API_PATHS.PLACE_BLACKLIST_GLOBAL(placeId), {
        method: 'PUT',
        body: { assign }
      })
    }
  }
}
```

### 3f. Composable Pattern

File: `app/modules/maps/ui/composables/useBlacklist.ts`

Primary reference: `useUsers.ts` — copy its state shape, debounce pattern, filter watcher pattern, and error handling exactly. Secondary reference: `useMaps.ts` — for toast feedback on mutation actions.

Key structural decisions derived from the existing patterns:

**State:**

```ts
const items = ref<BlacklistPlace[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(10)
const loading = ref(false)
const q = ref('') // name search — debounced
const typeFilter = ref('') // filter by type
const addressFilter = ref('') // filter by address
const orderFilter = ref<'ASC' | 'DESC'>('DESC') // rating sort
```

**Role routing via `useAuth`:**

```ts
const { isAdmin } = useAuth()
```

`isAdmin` is a `computed(() => user.value?.role === 'admin')`. The composable uses it to pick the correct fetch and mutation methods. This is the exact pattern STATE.md described.

**Debounce for `q`** (matches `useUsers.ts` exactly):

```ts
let searchTimeout: NodeJS.Timeout
watch(q, () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    page.value = 1
    fetchBlacklist()
  }, 300)
})
```

**Immediate watchers for filters** (matches `useUsers.ts` `watch([roleFilter, statusFilter])`):

```ts
watch([typeFilter, addressFilter, orderFilter], () => {
  page.value = 1
  fetchBlacklist()
})
```

**Fetch function** — calls the role-correct repository method:

```ts
const fetchBlacklist = async () => {
  loading.value = true
  try {
    const response = await (isAdmin.value
      ? repository.getGlobalBlacklist({ ... })
      : repository.getBlacklist({ ... }))
    items.value = response.items
    total.value = response.pagination.total
    page.value = response.pagination.page
    limit.value = response.pagination.limit
  } catch (err) {
    const error = err as FetchError<Error>
    showError(error.data?.errorCode || '')
  } finally {
    loading.value = false
  }
}
```

**Mutation methods** — return boolean for success signaling (matches `createUser`, `updateUser`):

```ts
const addToBlacklist = async (placeId: string) => { ... }
const removeFromBlacklist = async (placeId: string) => { ... }
```

Both call `repository.assignToBlacklist` or `repository.assignToGlobalBlacklist` depending on role, then refetch.

---

## 4. Role Detection

`useAuth` is located at `app/modules/auth/ui/composables/useAuth.ts`. It exposes:

- `isAdmin: computed` — `true` when `user.value?.role === 'admin'`
- `hasRole(roles)` — for more granular role checks

The composable uses `useUserSession()` (Nuxt auth-utils), which means `user` is the session object set during login. The `UserRole` type is `'admin' | 'commercial' | 'read_only' | 'coordinator'`.

For the blacklist feature, `isAdmin` is sufficient — commercial users hit the personal endpoint, admins hit the global endpoint. No other roles (coordinator, read_only) need blacklist access per requirements.

---

## 5. Error Handling Pattern

All composables use `useErrorToast` from `app/modules/shared/ui/composables/useErrorToast.ts`:

```ts
const { showError } = useErrorToast()
// ...
catch (err) {
  const error = err as FetchError<Error>
  showError(error.data?.errorCode || '')
}
```

The `Error` type from `app/modules/shared/infra/Error.ts` has `errorCode: string` — pass that string to `showError`, which looks up the i18n key.

For successful mutations, `useMaps.ts` pattern shows direct `toast.add()` calls with `color: 'success'`. Since Phase 1 only covers the data layer (no toast keys until Phase 2 i18n), the toast calls in `addToBlacklist`/`removeFromBlacklist` can be left as placeholders or added with hardcoded strings to be replaced in Phase 2.

---

## 6. Key Decisions and Edge Cases for Planning

### Decision 1: Where to put the repository — separate file or extend mapsRepository

The existing `mapsRepository.ts` already has assignment methods (`assignCommercialAdmin`, `selfAssignCommercial`). The blacklist adds 4 more methods with a very similar shape. Two options:

- **Option A:** Add to `mapsRepository.ts` — simpler, one less file
- **Option B:** New `blacklistRepository.ts` — follows single-responsibility; the composable only depends on what it needs

**Recommendation: Option B (separate file).** The blacklist composable is self-contained and will be used from a different page than the maps composable. A separate repository file keeps the maps repository clean and avoids a growing god-file.

### Decision 2: `BlacklistQuery` — separate queries file or inline in repository

`UsersQuery.ts` is a separate file in `queries/`. The maps module has an empty `queries/index.ts`. Follow the users pattern — put `BlacklistQuery.ts` in `infra/queries/` and re-export from `queries/index.ts`.

### Decision 3: `createdAt` as `Date` vs `string` in domain

The domain should model the rich type — `Date` — since `PlaceDetail.ts` does the same conversion for reviews. The table in Phase 2 will format it for display using a utility (see `app/modules/shared/utils/date.ts`).

### Decision 4: `orderBy` field name for rating sort

INFRA-05 says `order` and `orderBy`. The requirement says "sorting by rating". The `orderBy` value sent to the API would be `'rating'`. The composable can expose a single `ratingOrder: ref<'ASC' | 'DESC'>` which internally maps to `{ order: ratingOrder.value, orderBy: 'rating' }` in the query. This keeps the composable interface clean for Phase 2 table consumers.

### Decision 5: Immediate initial fetch

`useUsers.ts` does NOT auto-fetch on mount — it exposes `fetchUsers` for the consumer to call. `useMaps.ts` auto-fetches via `onMounted` conditionally. For `useBlacklist`, the table page will always want an immediate fetch, so exposing `fetchBlacklist` and letting the consumer call it on `onMounted` is the cleanest approach (matches `useUsers` pattern and avoids SSR issues).

### Decision 6: `MAPS_API_PATHS` — update existing frozen object or keep separate

`Object.freeze` makes the object immutable at runtime but TypeScript allows function values. The cleanest approach is to add the 4 new blacklist paths directly to the existing `MAPS_API_PATHS` object — one source of truth for the maps module's API surface. Note that `Object.freeze` with function values is fine; `usersApiPaths.ts` uses a non-frozen object with function values.

---

## 7. Files to Create / Modify — Summary

| Action | File                                               |
| ------ | -------------------------------------------------- |
| UPDATE | `app/modules/maps/infra/mapsApiPaths.ts`           |
| CREATE | `app/modules/maps/domain/BlacklistPlace.ts`        |
| UPDATE | `app/modules/maps/domain/index.ts`                 |
| CREATE | `app/modules/maps/infra/dto/BlacklistPlaceDto.ts`  |
| UPDATE | `app/modules/maps/infra/dto/index.ts`              |
| CREATE | `app/modules/maps/infra/queries/BlacklistQuery.ts` |
| UPDATE | `app/modules/maps/infra/queries/index.ts`          |
| CREATE | `app/modules/maps/infra/blacklistRepository.ts`    |
| UPDATE | `app/modules/maps/infra/index.ts`                  |
| CREATE | `app/modules/maps/ui/composables/useBlacklist.ts`  |

Total: 5 new files, 5 updated files.

---

## 8. Requirements Coverage Check

| Requirement | What covers it                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------ |
| INFRA-01    | `BlacklistPlace.ts` — TypeScript interface with id, name, type, address, rating, userRatingCount, createdAt        |
| INFRA-02    | `BlacklistPlaceDto.ts` + `buildBlacklistPlace()` / `buildBlacklistResult()` in domain                              |
| INFRA-03    | `mapsApiPaths.ts` — 4 new entries (GET blacklist, GET blacklist/global, PUT blacklist, PUT blacklist/global)       |
| INFRA-04    | `blacklistRepository.ts` — 4 methods: getBlacklist, getGlobalBlacklist, assignToBlacklist, assignToGlobalBlacklist |
| INFRA-05    | `BlacklistQuery.ts` — page, limit, name, type, address, order, orderBy                                             |
| COMP-01     | `useBlacklist.ts` — items, pagination (total/page/limit), loading, filter refs                                     |
| COMP-02     | `useBlacklist.ts` — fetchBlacklist branches on `isAdmin` to call correct repository method                         |
| COMP-03     | `useBlacklist.ts` — `q` watcher with 300ms debounce resets page to 1 and refetches                                 |
| COMP-04     | `useBlacklist.ts` — `orderFilter` ref ('ASC'/'DESC') maps to `{ order, orderBy: 'rating' }` in query               |
| COMP-05     | `useBlacklist.ts` — `typeFilter` and `addressFilter` refs watched immediately                                      |
| COMP-06     | `useBlacklist.ts` — `addToBlacklist(id)` and `removeFromBlacklist(id)` call role-correct PUT endpoint              |

All 11 requirements are covered with clear file/logic ownership.
