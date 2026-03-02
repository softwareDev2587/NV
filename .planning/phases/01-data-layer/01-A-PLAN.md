---
wave: 1
depends_on: []
files_modified:
  - app/modules/maps/domain/BlacklistPlace.ts (CREATE)
  - app/modules/maps/domain/index.ts (UPDATE)
  - app/modules/maps/infra/dto/BlacklistPlaceDto.ts (CREATE)
  - app/modules/maps/infra/dto/index.ts (UPDATE)
  - app/modules/maps/infra/queries/BlacklistQuery.ts (CREATE)
  - app/modules/maps/infra/queries/index.ts (UPDATE)
  - app/modules/maps/infra/mapsApiPaths.ts (UPDATE)
  - app/modules/maps/infra/blacklistRepository.ts (CREATE)
  - app/modules/maps/infra/index.ts (UPDATE)
requirements:
  - INFRA-01
  - INFRA-02
  - INFRA-03
  - INFRA-04
  - INFRA-05
autonomous: true
---

## Goal

All blacklist infrastructure pieces exist and are wired together: domain types with builder functions, DTOs matching the API response shape, query type for pagination/filtering, API path constants, and a repository factory with 4 methods (getBlacklist, getGlobalBlacklist, assignToBlacklist, assignToGlobalBlacklist).

## Tasks

<task id="A1" title="Create BlacklistPlaceDto type" req="INFRA-02">
Create `app/modules/maps/infra/dto/BlacklistPlaceDto.ts` with two exported types:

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

Then update `app/modules/maps/infra/dto/index.ts` to add:

```ts
export * from './BlacklistPlaceDto'
```

</task>

<task id="A2" title="Create BlacklistQuery type" req="INFRA-05">
Create `app/modules/maps/infra/queries/BlacklistQuery.ts`:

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

Then update `app/modules/maps/infra/queries/index.ts` to add:

```ts
export * from './BlacklistQuery'
```

The queries/index.ts is currently empty — this will be its first export.
</task>

<task id="A3" title="Create BlacklistPlace domain type and builders" req="INFRA-01,INFRA-02">
Create `app/modules/maps/domain/BlacklistPlace.ts`:

```ts
import type { BlacklistPlaceDto, BlacklistResponseDto } from '../infra/dto'

export type BlacklistPlace = {
  id: string
  name: string
  type: string
  address: string
  rating: number
  userRatingCount: number
  createdAt: Date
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

Key details:

- `createdAt` is `Date` in domain (string in DTO), converted via `new Date()` in builder — matches `PlaceDetail.ts` pattern for `publishTime`
- `buildBlacklistResult` maps the full paginated response, extracting pagination as-is

Then update `app/modules/maps/domain/index.ts` to add:

```ts
export * from './BlacklistPlace'
```

</task>

<task id="A4" title="Add blacklist API paths to MAPS_API_PATHS" req="INFRA-03">
Update `app/modules/maps/infra/mapsApiPaths.ts` to add 4 new entries to the frozen object:

```ts
export const MAPS_API_PATHS = Object.freeze({
  NEARBY: '/prospecting-maps/nearby',
  PLACE_DETAIL: '/prospecting-maps/place',
  PLACE_COMMERCIAL: '/prospecting-maps/place',
  COMMERCIALS: '/users/commercials',
  BLACKLIST: '/prospecting-maps/places/blacklist',
  BLACKLIST_GLOBAL: '/prospecting-maps/places/blacklist/global',
  PLACE_BLACKLIST: (id: string) => `/prospecting-maps/place/${id}/blacklist`,
  PLACE_BLACKLIST_GLOBAL: (id: string) => `/prospecting-maps/place/${id}/blacklist/global`
})
```

Notes:

- The `$api` plugin strips `/api/v1` prefix, so paths start at `/prospecting-maps/...`
- GET list endpoints use `BLACKLIST` and `BLACKLIST_GLOBAL` (static paths)
- PUT mutation endpoints use `PLACE_BLACKLIST(id)` and `PLACE_BLACKLIST_GLOBAL(id)` (function paths, matching `usersApiPaths.ts` pattern for `changePassword`)
- `Object.freeze` with function values is valid — TypeScript handles it fine
  </task>

<task id="A5" title="Create blacklistRepository factory" req="INFRA-04">
Create `app/modules/maps/infra/blacklistRepository.ts`:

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

Pattern notes:

- Factory function returning object with methods — matches `mapsRepository.ts` and `usersRepository.ts`
- Uses `useNuxtApp()` inside the factory to access `$api` plugin
- GET methods accept `BlacklistQuery`, pass as `query` param, return mapped domain `BlacklistResult`
- PUT methods accept `placeId` and `assign` boolean, send `{ assign }` body, return void (204 No Content)

Then update `app/modules/maps/infra/index.ts` to add:

```ts
export * from './blacklistRepository'
```

</task>

## Verification

```
CHECK: BlacklistPlaceDto type has all 7 fields (id, name, type, address, rating, userRatingCount, createdAt as string)
CHECK: BlacklistResponseDto has pagination object and items array of BlacklistPlaceDto
CHECK: BlacklistPlace domain type has createdAt as Date (not string)
CHECK: buildBlacklistPlace converts createdAt string to Date
CHECK: buildBlacklistResult maps items and preserves pagination
CHECK: BlacklistQuery has page, limit, name, type, address, order ('ASC'|'DESC'), orderBy
CHECK: MAPS_API_PATHS has BLACKLIST, BLACKLIST_GLOBAL (strings), PLACE_BLACKLIST, PLACE_BLACKLIST_GLOBAL (functions taking id)
CHECK: blacklistRepository has 4 methods: getBlacklist, getGlobalBlacklist, assignToBlacklist, assignToGlobalBlacklist
CHECK: GET methods pass query params and return BlacklistResult
CHECK: PUT methods send { assign } body and return void
CHECK: All index.ts barrel files re-export the new modules
CHECK: TypeScript compiles without errors (run: npx nuxi typecheck or npx vue-tsc --noEmit)
```

## must_haves

- BlacklistPlace domain type with id, name, type, address, rating, userRatingCount, createdAt(Date) fields
- BlacklistPlaceDto with createdAt as string and BlacklistResponseDto with pagination + items
- Builder functions that map DTO to domain (createdAt string -> Date conversion)
- BlacklistQuery with page, limit, name, type, address, order, orderBy fields
- 4 API path entries in MAPS_API_PATHS (2 static GET paths, 2 function PUT paths)
- blacklistRepository factory with getBlacklist, getGlobalBlacklist, assignToBlacklist, assignToGlobalBlacklist
- All barrel index.ts files updated with new exports
