---
phase: '02-blacklist-ui'
plan: '02-A'
subsystem: 'maps/blacklist-ui'
tags: [blacklist-table, navigation, i18n, page, vue-components]
dependency_graph:
  requires: [blacklistRepository, BlacklistPlace, useBlacklist, formatDate]
  provides: [BlacklistTable, blacklist-page, blacklist-nav-button, blacklist-i18n-strings]
  affects: [maps-module, maps-index-page]
tech_stack:
  added: []
  patterns:
    [
      UsersTable-pattern,
      dashboard-page-pattern,
      defineModel,
      resolveComponent,
      render-function-columns
    ]
key_files:
  created:
    - app/modules/maps/ui/components/BlacklistTable.vue
    - app/pages/(dashboard)/maps/blacklist.vue
  modified:
    - app/modules/maps/ui/maps.es.ts
    - app/pages/(dashboard)/maps/index.vue
key_decisions:
  - 'Followed UsersTable pattern exactly for BlacklistTable (resolveComponent, defineModel, computed columns)'
  - 'No role middleware on blacklist page - composable handles role-based API routing internally'
  - "typeOptions only has 'all types' reset option for now - backend types are freeform strings"
  - 'Mobile toggle buttons get md:hidden individually instead of wrapping div to keep blacklist button always visible'
metrics:
  duration_minutes: 2
  tasks_completed: 4
  tasks_total: 4
  files_created: 2
  files_modified: 2
  completed_date: '2026-02-25'
---

# Phase 2 Plan A: Blacklist Table View, Navigation, and i18n Summary

**One-liner:** BlacklistTable component with search/filter/pagination following UsersTable pattern, dedicated blacklist page wiring useBlacklist composable, nav button in maps index, and full Spanish i18n strings.

## Tasks Completed

| Task | Name                                     | Commit  | Files              |
| ---- | ---------------------------------------- | ------- | ------------------ |
| A1   | Add blacklist i18n strings to maps.es.ts | a55b6aa | maps.es.ts         |
| A2   | Create BlacklistTable component          | a55b6aa | BlacklistTable.vue |
| A3   | Create blacklist page                    | a55b6aa | blacklist.vue      |
| A4   | Add blacklist nav button to maps index   | a55b6aa | index.vue          |

## What Was Built

### i18n Strings (`maps.es.ts`)

- `mapsPage.blacklist.subtitle`: Page title "Lista negra"
- `mapsPage.blacklist.navButton`: Navigation button label
- `mapsPage.blacklist.table.*`: 13 keys for table headers, filters, empty state, success toast
- `mapsPage.blacklist.detail.*`: 4 keys for place detail integration (consumed by Plan 02-B)

### BlacklistTable Component (`BlacklistTable.vue`)

- UInput search with `defineModel<string>('q')` for debounced name search
- USelect type filter with "all types" reset option
- USelect order filter with DESC (default) and ASC options
- UTable with 7 render-function columns: name (font-medium), type (UBadge neutral), address (truncated), rating (1 decimal), userRatingCount, createdAt (formatDate), actions (trash button)
- UPagination with computed get/set pattern matching UsersTable
- `resolveComponent('UBadge')` and `resolveComponent('UButton')` at setup scope
- Actions column uses `identifier` (not `accessorKey`) with remove emit

### Blacklist Page (`blacklist.vue`)

- `definePageMeta({ layout: 'dashboard' })` with no role middleware
- DashboardSubMenu header with back button (`navigateTo('/maps')`) in `#left` slot
- BlacklistTable in `#body` slot wired to useBlacklist composable via props and v-model
- `handleRemove` calls `removeFromBlacklist(place.id)` and shows success toast
- `fetchBlacklist()` called in `onMounted`
- Page pagination handler sets `page` then calls `fetchBlacklist()`

### Maps Index Navigation (`index.vue`)

- Blacklist UButton added as first child in DashboardSubMenu `#right` slot
- Uses `i-heroicons-no-symbol` icon, `color="neutral" variant="ghost"`
- `navigateTo('/maps/blacklist')` for programmatic navigation
- Mobile toggle buttons moved from wrapping `md:hidden` div to individual `class="md:hidden"`

## Verification Results

- TypeScript compiles with zero errors (`npx vue-tsc --noEmit` passed)
- All 4 files (2 created, 2 modified) exist on disk
- Commit a55b6aa contains all changes
- All i18n keys present with proper Spanish accents
- BlacklistTable follows UsersTable pattern exactly

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check: PASSED
