---
phase: '01-data-layer'
plan: '01-A'
subsystem: 'maps/blacklist'
tags: [data-layer, repository, domain, dto, api-paths]
dependency_graph:
  requires: []
  provides:
    [
      blacklistRepository,
      BlacklistPlace,
      BlacklistResult,
      BlacklistPlaceDto,
      BlacklistResponseDto,
      BlacklistQuery
    ]
  affects: [maps-module]
tech_stack:
  added: []
  patterns: [repository-factory, dto-to-domain-mapping, barrel-exports]
key_files:
  created:
    - app/modules/maps/infra/dto/BlacklistPlaceDto.ts
    - app/modules/maps/infra/queries/BlacklistQuery.ts
    - app/modules/maps/domain/BlacklistPlace.ts
    - app/modules/maps/infra/blacklistRepository.ts
  modified:
    - app/modules/maps/infra/dto/index.ts
    - app/modules/maps/infra/queries/index.ts
    - app/modules/maps/domain/index.ts
    - app/modules/maps/infra/mapsApiPaths.ts
    - app/modules/maps/infra/index.ts
key_decisions:
  - 'Followed existing mapsRepository factory pattern for blacklistRepository'
  - 'Used function values in Object.freeze for PLACE_BLACKLIST and PLACE_BLACKLIST_GLOBAL paths'
  - 'createdAt converts string DTO to Date domain, consistent with PlaceDetail publishTime pattern'
metrics:
  duration_minutes: 3
  tasks_completed: 5
  tasks_total: 5
  files_created: 4
  files_modified: 5
  completed_date: '2026-02-25'
---

# Phase 1 Plan A: Blacklist Data Layer Infrastructure Summary

**One-liner:** Repository factory with DTO-to-domain mapping for blacklist CRUD operations using 4 API path constants and paginated query types.

## Tasks Completed

| Task | Name                                           | Commit  | Files                                  |
| ---- | ---------------------------------------------- | ------- | -------------------------------------- |
| A1   | Create BlacklistPlaceDto type                  | 062286d | BlacklistPlaceDto.ts, dto/index.ts     |
| A2   | Create BlacklistQuery type                     | f4246ed | BlacklistQuery.ts, queries/index.ts    |
| A3   | Create BlacklistPlace domain type and builders | 36991d6 | BlacklistPlace.ts, domain/index.ts     |
| A4   | Add blacklist API paths to MAPS_API_PATHS      | 49d5a47 | mapsApiPaths.ts                        |
| A5   | Create blacklistRepository factory             | 5128d29 | blacklistRepository.ts, infra/index.ts |

## What Was Built

### DTO Layer (`infra/dto/BlacklistPlaceDto.ts`)

- `BlacklistPlaceDto`: 7 fields — id, name, type, address, rating, userRatingCount, createdAt (as string)
- `BlacklistResponseDto`: pagination object (total, page, limit) + items array of BlacklistPlaceDto

### Query Type (`infra/queries/BlacklistQuery.ts`)

- `BlacklistQuery`: optional page, limit, name, type, address, order (ASC|DESC), orderBy fields
- First export in the queries barrel file

### Domain Layer (`domain/BlacklistPlace.ts`)

- `BlacklistPlace`: domain type with createdAt as `Date` (not string)
- `BlacklistResult`: paginated domain result with items and pagination
- `buildBlacklistPlace`: maps DTO to domain, converts createdAt string to Date via `new Date()`
- `buildBlacklistResult`: maps full paginated response including pagination pass-through

### API Paths (`infra/mapsApiPaths.ts`)

- `BLACKLIST`: static path `/prospecting-maps/places/blacklist` (GET list)
- `BLACKLIST_GLOBAL`: static path `/prospecting-maps/places/blacklist/global` (GET global list)
- `PLACE_BLACKLIST(id)`: function path for PUT mutation
- `PLACE_BLACKLIST_GLOBAL(id)`: function path for PUT global mutation

### Repository (`infra/blacklistRepository.ts`)

- Factory function pattern matching `mapsRepository.ts`
- `getBlacklist(query)`: GET with BlacklistQuery, returns BlacklistResult
- `getGlobalBlacklist(query)`: GET with BlacklistQuery, returns BlacklistResult
- `assignToBlacklist(placeId, assign)`: PUT with `{ assign }` body, returns void
- `assignToGlobalBlacklist(placeId, assign)`: PUT with `{ assign }` body, returns void

## Verification Results

- All 9 files (4 created, 5 modified) exist on disk
- All 5 commits exist and are properly scoped
- TypeScript typecheck: no errors in any of the new blacklist files
- Pre-existing errors in authRepository.ts and usersRepository.ts are out of scope (unrelated to this plan)

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check: PASSED

All created files confirmed present. All commits verified in git log.
