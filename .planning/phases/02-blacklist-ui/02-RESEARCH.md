# Phase 2: Blacklist UI - Research

**Researched:** 2026-02-25
**Domain:** Vue 3 / Nuxt UI v3 components, i18n, file-based routing, composable-driven UI
**Confidence:** HIGH

## Summary

Phase 2 builds the user-facing blacklist UI on top of the Phase 1 data layer. The codebase has a well-established pattern for table views (UsersTable), page composition (users.vue), navigation (DashboardSubMenu + DashboardSideBar), and i18n (per-module `.es.ts` files aggregated into a single locale). All Phase 2 components can be built by replicating these existing patterns with minimal deviation.

The key technical insight is that this project uses **Nuxt UI v3** (package `@nuxt/ui@4.3.0`), which wraps TanStack Table for `UTable` and Reka UI for `UPagination`. Column definitions use render functions (`h()`) with `resolveComponent` for Nuxt UI components. The blacklist composable (`useBlacklist`) already exposes all state, filters, and mutation methods needed by the UI.

**Primary recommendation:** Build BlacklistTable as a near-copy of UsersTable (same UTable + render-function columns + UPagination pattern), create a new page at `app/pages/(dashboard)/maps/blacklist.vue`, add a navigation button in the maps index DashboardSubMenu, add a blacklist button on the place detail page, and add all Spanish translations to `maps.es.ts`.

<phase_requirements>

## Phase Requirements

| ID        | Description                                                                              | Research Support                                                                                           |
| --------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| TABLE-01  | Blacklist table component following UsersTable pattern                                   | UsersTable.vue fully documented below -- column defs, filters, pagination, action buttons                  |
| TABLE-02  | Table displays columns: name, type, address, rating, userRatingCount, createdAt, actions | BlacklistPlace domain type has all these fields; column render patterns from UsersTable                    |
| TABLE-03  | Table has search input for filtering by name                                             | UInput with v-model pattern from UsersTable; useBlacklist exposes `q` ref                                  |
| TABLE-04  | Table has filter selects for type and sort order                                         | USelect pattern from UsersTable; useBlacklist exposes `typeFilter` and `orderFilter` refs                  |
| TABLE-05  | Table has pagination synced with API                                                     | UPagination pattern from UsersTable; useBlacklist exposes `page`, `limit`, `total`                         |
| TABLE-06  | Table has remove action button per row                                                   | UButton render function pattern from UsersTable actions column; useBlacklist exposes `removeFromBlacklist` |
| DETAIL-01 | Blacklist button on place detail page                                                    | maps/[id].vue structure documented; PlaceCommercialAssignment shows button pattern                         |
| DETAIL-02 | Blacklist button calls correct PUT endpoint based on role                                | useBlacklist.addToBlacklist already handles role routing internally                                        |
| DETAIL-03 | Success/error toast feedback                                                             | useToast pattern documented from useMaps and useUsers; useErrorToast for errors                            |
| NAV-01    | Sub-menu button in maps page header                                                      | DashboardSubMenu documented with #right slot pattern                                                       |
| NAV-02    | Blacklist view is a new page/route within maps module                                    | File-based routing: `app/pages/(dashboard)/maps/blacklist.vue`                                             |
| NAV-03    | Navigation back from blacklist to maps                                                   | DashboardSubMenu #left slot with back button pattern from maps/[id].vue                                    |
| I18N-01   | All blacklist UI strings in Spanish locale                                               | maps.es.ts structure documented; aggregation pattern in i18n/locales/es.ts                                 |

</phase_requirements>

## Standard Stack

### Core (already installed, no new dependencies)

| Library              | Version   | Purpose                                                                       | Why Standard                           |
| -------------------- | --------- | ----------------------------------------------------------------------------- | -------------------------------------- |
| @nuxt/ui             | 4.3.0     | UTable, UInput, USelect, UPagination, UButton, UBadge, UCard, UDashboardPanel | Already used throughout the app        |
| @nuxtjs/i18n         | 10.2.1    | useI18n composable, `t()` function                                            | Already configured with Spanish locale |
| vue                  | 3.5.26    | `h()`, `ref`, `computed`, `watch`, `resolveComponent`                         | Framework                              |
| @tanstack/table-core | (bundled) | TableColumn type for UTable column definitions                                | Bundled with Nuxt UI v3                |

### No New Dependencies Needed

All components use existing Nuxt UI components. No new packages to install.

## Architecture Patterns

### Project Module Structure (maps module)

```
app/modules/maps/
  domain/
    BlacklistPlace.ts          # [Phase 1] Types + builder
    PlaceDetail.ts             # Existing place detail types
  infra/
    blacklistRepository.ts     # [Phase 1] API calls
    mapsApiPaths.ts            # [Phase 1] API path constants
    dto/
      BlacklistPlaceDto.ts     # [Phase 1] DTO types
    queries/
      BlacklistQuery.ts        # [Phase 1] Query params type
  ui/
    maps.es.ts                 # i18n strings (ADD blacklist section here)
    composables/
      useBlacklist.ts          # [Phase 1] State + methods
      useMaps.ts               # Existing maps composable
    components/
      BlacklistTable.vue       # [Phase 2] NEW - table component
      PlaceInfoSummary.vue     # Existing - reference for card layout
      PlaceCommercialAssignment.vue  # Existing - reference for button patterns
```

### New Page Route

```
app/pages/(dashboard)/maps/
  index.vue                    # Existing maps search page
  [id].vue                     # Existing place detail page
  blacklist.vue                # [Phase 2] NEW - blacklist page
```

### Pattern 1: Table Component (from UsersTable.vue)

**What:** A component that receives data + state via props/v-model, renders UTable with render-function columns, filters above, pagination below.

**When to use:** Any data listing with server-side pagination.

**Key structure:**

```vue
<template>
  <!-- Filters row -->
  <div class="flex items-center gap-2">
    <UInput
      v-model="inputSearch"
      icon="i-heroicons-magnifying-glass"
      :placeholder="t('...')"
      class="flex-1"
    />
    <USelect
      v-model="filterValue"
      :items="options"
      :placeholder="t('...')"
      value-key="value"
      class="w-48"
    />
  </div>

  <!-- Table -->
  <UTable size="sm" :loading="loading" :data="items" :columns="columns" class="w-full" />

  <!-- Pagination -->
  <div class="flex justify-end">
    <UPagination
      v-model="currentPage"
      :page-count="limit"
      :total="total"
      @update:page="(p) => emit('update:page', p)"
    />
  </div>
</template>

<script setup lang="ts">
import { h, resolveComponent, computed } from 'vue'
import type { TableColumn } from '@nuxt/ui'

// resolveComponent for Nuxt UI components used in render functions
const UBadge = resolveComponent('UBadge')
const UButton = resolveComponent('UButton')

// Column definitions using TanStack Table API
const columns = computed<TableColumn<MyType>[]>(() => [
  {
    accessorKey: 'fieldName',
    header: t('i18n.key'),
    cell: ({ row }) => {
      return h('span', {}, row.original.fieldName)
    }
  },
  {
    identifier: 'actions', // Use 'identifier' for non-data columns
    header: t('i18n.actions'),
    cell: ({ row }) => {
      return h(UButton, {
        icon: 'i-heroicons-trash',
        size: 'sm',
        color: 'error',
        variant: 'ghost',
        onClick: () => emit('remove', row.original)
      })
    }
  }
])
</script>
```

### Pattern 2: Page Composition (from users.vue)

**What:** A page wraps UDashboardPanel with header (DashboardSubMenu) and body (table component). Composable is instantiated at page level and props/events wired to child component.

**Key structure:**

```vue
<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('...')">
          <template #right>
            <!-- Action buttons go here -->
          </template>
        </DashboardSubMenu>
      </template>
      <template #body>
        <BlacklistTable
          :items="items"
          :loading="loading"
          :page="page"
          :limit="limit"
          :total="total"
          v-model:q="q"
          v-model:typeFilter="typeFilter"
          v-model:orderFilter="orderFilter"
          @update:page="
            (p) => {
              page = p
              fetchBlacklist()
            }
          "
          @remove="handleRemove"
        />
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })
const {
  items,
  total,
  page,
  limit,
  loading,
  q,
  typeFilter,
  orderFilter,
  fetchBlacklist,
  removeFromBlacklist
} = useBlacklist()
onMounted(() => fetchBlacklist())
</script>
```

### Pattern 3: DashboardSubMenu with Navigation (from maps/[id].vue)

**What:** DashboardSubMenu has `#left` and `#right` slots. Back navigation uses a UButton in `#left`.

**Key structure:**

```vue
<DashboardSubMenu :title="t('blacklist.subtitle')">
  <template #left>
    <UButton icon="i-heroicons-chevron-left-20-solid"
      @click="navigateTo('/maps')" />
  </template>
</DashboardSubMenu>
```

### Pattern 4: Toast Success/Error Feedback (from useMaps.ts + useErrorToast.ts)

**What:** Success uses `useToast().add()` directly; errors use `useErrorToast().showError()`.

**Key structure:**

```typescript
// Success toast (from useMaps.ts)
toast.add({
  title: t('mapsPage.commercial.assignSuccess'),
  color: 'success'
})

// Error toast (from useErrorToast.ts)
const { showError } = useErrorToast()
showError(error.data?.errorCode || '')
// This internally calls: toast.add({ title: 'Error', description: t(errorMessage), color: 'error' })
```

### Pattern 5: i18n Module Locale Files

**What:** Each module has a `*.es.ts` file exporting a default object. These are imported and spread into `i18n/locales/es.ts`.

**Structure:**

```
i18n/
  index.ts         # Config: { defaultLocale: 'es', locales: [{ code: 'es', file: 'es.ts' }] }
  locales/
    es.ts          # Aggregates: import maps from '../../app/modules/maps/ui/maps.es'
                   # export default { ...maps, ...users, ...common, auth, ...ai }
```

**maps.es.ts pattern:** Top-level key is `mapsPage`, with nested objects for each section. Blacklist strings should be added as a new nested key (e.g., `blacklist`) under `mapsPage`.

### Anti-Patterns to Avoid

- **Do NOT use `defineModel` in the page.** Only the table component uses `defineModel` for filter v-model bindings. The page passes refs directly.
- **Do NOT import Nuxt UI components directly in render functions.** Use `resolveComponent('UBadge')` at the top of `<script setup>` to get the auto-imported component reference.
- **Do NOT add a page watch for pagination in the composable.** The page change triggers `fetchBlacklist()` via the `@update:page` event handler in the parent page, not via a watcher. Only `q`, `typeFilter`, `addressFilter`, and `orderFilter` have watchers in the composable.
- **Do NOT create a separate i18n file for blacklist.** Add strings to the existing `maps.es.ts` since blacklist is part of the maps module.

## Don't Hand-Roll

| Problem                | Don't Build                | Use Instead                                      | Why                                                              |
| ---------------------- | -------------------------- | ------------------------------------------------ | ---------------------------------------------------------------- |
| Table rendering        | Custom table HTML          | UTable with TanStack columns                     | Handles loading, empty state, responsive layout                  |
| Pagination logic       | Manual page calculation    | UPagination component                            | Already handles page math, v-model binding                       |
| Toast notifications    | Custom notification system | useToast() / useErrorToast()                     | Already integrated with Nuxt UI's toast system                   |
| Route-based rendering  | Manual route matching      | Nuxt file-based routing                          | Just create the file, the route is automatic                     |
| Component auto-import  | Manual import statements   | Nuxt auto-import via nuxt.config components glob | Components in `modules/**/components/**/*.vue` are auto-imported |
| Composable auto-import | Manual import in pages     | Nuxt auto-import via nuxt.config imports dirs    | Composables in `modules/**/composables/**` are auto-imported     |

## Common Pitfalls

### Pitfall 1: UPagination v-model vs @update:page duplication

**What goes wrong:** Using both `v-model` and `@update:page` on UPagination can cause double-firing.
**Why it happens:** `v-model` already handles the update internally.
**How to avoid:** Follow the UsersTable pattern exactly -- use `v-model="currentPage"` with a computed get/set, AND `@update:page` for the parent emit. The computed setter handles the local state, the emit tells the parent.
**Warning signs:** Page jumps or double API calls on pagination click.

### Pitfall 2: resolveComponent must be called at setup scope

**What goes wrong:** `resolveComponent('UButton')` called inside a function returns wrong/undefined component.
**Why it happens:** Vue's `resolveComponent` relies on the current component instance which is only available during setup.
**How to avoid:** Call `resolveComponent` at the top level of `<script setup>`, assign to a const, then use that const in render functions.
**Warning signs:** "Failed to resolve component" warnings at runtime.

### Pitfall 3: Pagination page-count prop

**What goes wrong:** Using wrong prop name for items per page.
**Why it happens:** Nuxt UI v3 renamed props from v2. The type definition shows `itemsPerPage` but the existing codebase uses `:page-count`.
**How to avoid:** Follow the existing UsersTable pattern: `:page-count="limit"`. This works in the existing codebase.
**Warning signs:** Pagination shows wrong number of pages.

### Pitfall 4: Missing fetchBlacklist on page mount

**What goes wrong:** Blacklist table shows empty on initial load.
**Why it happens:** The composable does NOT auto-fetch. Unlike some composables that fetch in `onMounted`, `useBlacklist` requires explicit `fetchBlacklist()` call.
**How to avoid:** Call `fetchBlacklist()` in the page's `onMounted` hook (same as UsersTable page calls `fetchUsers()`).
**Warning signs:** Empty table on first load.

### Pitfall 5: addToBlacklist from detail page needs separate composable instance

**What goes wrong:** Importing `useBlacklist` in the detail page brings in all table state (page, filters) which is unnecessary.
**Why it happens:** The composable creates new refs each time.
**How to avoid:** This is actually fine -- each `useBlacklist()` call creates a fresh instance. Only use `addToBlacklist` from the returned object. The table state refs will exist but won't be used. The composable is lightweight.
**Warning signs:** None -- this works correctly.

### Pitfall 6: Place ID for blacklisting

**What goes wrong:** Using wrong ID field.
**Why it happens:** `PlaceDetail.id` is the Google Place ID string, same format as `BlacklistPlace.id`.
**How to avoid:** Use `selectedPlace.value.id` from `useMaps()` when calling `addToBlacklist(placeId)`.
**Warning signs:** 400 errors from the API.

## Code Examples

### BlacklistTable Column Definitions (derived from UsersTable pattern + BlacklistPlace fields)

```typescript
// Source: UsersTable.vue pattern applied to BlacklistPlace domain type
import { h, resolveComponent, computed } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { BlacklistPlace } from '~/modules/maps/domain/BlacklistPlace'
import { formatDate } from '~/modules/shared/utils/date'

const UBadge = resolveComponent('UBadge')
const UButton = resolveComponent('UButton')

const columns = computed<TableColumn<BlacklistPlace>[]>(() => [
  {
    accessorKey: 'name',
    header: t('blacklist.table.name'),
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.name)
  },
  {
    accessorKey: 'type',
    header: t('blacklist.table.type'),
    cell: ({ row }) => h(UBadge, { color: 'neutral', variant: 'subtle' }, () => row.original.type)
  },
  {
    accessorKey: 'address',
    header: t('blacklist.table.address'),
    cell: ({ row }) => h('span', { class: 'truncate max-w-xs' }, row.original.address)
  },
  {
    accessorKey: 'rating',
    header: t('blacklist.table.rating'),
    cell: ({ row }) => h('span', {}, row.original.rating?.toFixed(1) ?? '-')
  },
  {
    accessorKey: 'userRatingCount',
    header: t('blacklist.table.reviewCount'),
    cell: ({ row }) => h('span', {}, String(row.original.userRatingCount ?? 0))
  },
  {
    accessorKey: 'createdAt',
    header: t('blacklist.table.createdAt'),
    cell: ({ row }) => formatDate(row.original.createdAt)
  },
  {
    identifier: 'actions',
    header: t('blacklist.table.actions'),
    cell: ({ row }) => {
      return h(UButton, {
        icon: 'i-heroicons-trash',
        size: 'sm',
        color: 'error',
        variant: 'ghost',
        onClick: () => emit('remove', row.original)
      })
    }
  }
])
```

### DashboardSubMenu Navigation Button (maps/index.vue modification)

```vue
<!-- Add inside DashboardSubMenu #right slot in maps/index.vue -->
<UButton
  :label="t('blacklist.navButton')"
  icon="i-heroicons-no-symbol"
  size="sm"
  color="neutral"
  variant="ghost"
  @click="navigateTo('/maps/blacklist')"
/>
```

### Blacklist Button on Place Detail Page (maps/[id].vue addition)

```vue
<!-- Add after PlaceCommercialAssignment in the detail page -->
<UCard>
  <template #header>
    <div class="flex items-center gap-2">
      <UIcon name="i-heroicons-no-symbol" class="size-5 text-error" />
      <h3 class="text-lg font-semibold">{{ t('blacklist.detail.title') }}</h3>
    </div>
  </template>
  <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
    <p class="text-sm text-gray-500">{{ t('blacklist.detail.description') }}</p>
    <UButton
      :loading="blacklistLoading"
      color="error"
      variant="soft"
      size="sm"
      icon="i-heroicons-no-symbol"
      @click="handleBlacklist"
    >
      {{ t('blacklist.detail.addButton') }}
    </UButton>
  </div>
</UCard>
```

### Toast Pattern for Blacklist Actions

```typescript
// Success toast after blacklisting from detail page
const toast = useToast()
const { t } = useI18n()

const handleBlacklist = async () => {
  const placeId = selectedPlace.value?.id
  if (!placeId) return
  const success = await addToBlacklist(placeId)
  if (success) {
    toast.add({
      title: t('blacklist.toast.addSuccess'),
      color: 'success'
    })
  }
  // Error is already handled inside useBlacklist via useErrorToast
}
```

### i18n Strings to Add to maps.es.ts

```typescript
// Add to maps.es.ts default export, inside the mapsPage object
blacklist: {
  subtitle: 'Lista negra',
  navButton: 'Lista negra',
  table: {
    name: 'Nombre',
    type: 'Tipo',
    address: 'Direccion',
    rating: 'Valoracion',
    reviewCount: 'Resenas',
    createdAt: 'Fecha de bloqueo',
    actions: 'Acciones',
    searchPlaceholder: 'Buscar por nombre...',
    allTypes: 'Todos los tipos',
    sortAsc: 'Valoracion ascendente',
    sortDesc: 'Valoracion descendente',
    empty: 'No hay lugares en la lista negra',
    removeSuccess: 'Lugar eliminado de la lista negra'
  },
  detail: {
    title: 'Lista negra',
    description: 'Anade este lugar a la lista negra para que no aparezca en los resultados de busqueda.',
    addButton: 'Anadir a lista negra',
    addSuccess: 'Lugar anadido a la lista negra'
  },
  toast: {
    addSuccess: 'Lugar anadido a la lista negra',
    removeSuccess: 'Lugar eliminado de la lista negra'
  }
}
```

## Existing Code Reference (Key Files Verbatim)

### UsersTable.vue (complete -- reference for BlacklistTable)

Located at: `app/modules/users/ui/components/UsersTable.vue`

```vue
<template>
  <div class="flex items-center gap-2">
    <UInput
      v-model="inputSearch"
      icon="i-heroicons-magnifying-glass"
      :placeholder="t('usersTable.filters.searchPlaceholder')"
      class="flex-1"
    />
    <USelect
      v-model="roleFilter"
      :items="roleOptions"
      :placeholder="t('usersTable.filters.allRoles')"
      value-key="value"
      class="w-48"
    />
    <USelect
      v-model="statusFilter"
      :items="statusOptions"
      :placeholder="t('usersTable.filters.allStatuses')"
      value-key="value"
      class="w-48"
    />
  </div>
  <UTable size="sm" :loading="loading" :data="users" :columns="columns" class="w-full" />
  <div class="flex justify-end">
    <UPagination
      v-model="currentPage"
      :page-count="limit"
      :total="total"
      @update:page="(p) => emit('update:page', p)"
    />
  </div>
</template>

<script setup lang="ts">
import { h, resolveComponent, computed } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { User, UserRole } from '~/modules/users/domain'
import { formatDate } from '~/modules/shared/utils/date'

const props = defineProps<{
  users: User[]
  loading: boolean
  page: number
  limit: number
  total: number
  roles: UserRole[]
}>()

const inputSearch = defineModel<string>('q')
const roleFilter = defineModel<UserRole | 'all'>('roleFilter')
const statusFilter = defineModel<'active' | 'inactive' | 'all'>('statusFilter')

const emit = defineEmits<{
  (e: 'update:page', value: number): void
  (e: 'edit:user', user: User): void
  (e: 'edit:password', user: User): void
}>()

const { t } = useI18n()
const UBadge = resolveComponent('UBadge')
const UButton = resolveComponent('UButton')
const UAvatar = resolveComponent('UAvatar')

const currentPage = computed({
  get: () => props.page,
  set: (value) => emit('update:page', value)
})

// ... column definitions with render functions (see full file)
</script>
```

### DashboardSubMenu.vue (complete)

Located at: `app/modules/shared/ui/components/dashboard/DashboardSubMenu.vue`

```vue
<template>
  <UDashboardToolbar class="flex justify-between w-full sticky top-0 z-10 bg-default">
    <div class="flex items-center gap-2">
      <slot name="left" />
      <h5 class="font-bold">{{ title }}</h5>
    </div>
    <div>
      <slot name="right" />
    </div>
  </UDashboardToolbar>
</template>

<script lang="ts" setup>
interface Props {
  title: string
}
const { title } = defineProps<Props>()
</script>
```

### useBlacklist.ts Return Values (Phase 1 -- what UI consumes)

```typescript
return {
  items, // ref<BlacklistPlace[]>
  total, // ref<number>
  page, // ref<number> (default: 1)
  limit, // ref<number> (default: 10)
  loading, // ref<boolean>
  q, // ref<string> (name search, debounced 300ms watcher)
  typeFilter, // ref<string>
  addressFilter, // ref<string>
  orderFilter, // ref<'ASC' | 'DESC'> (default: 'DESC')
  fetchBlacklist, // () => Promise<void> - loads items with current state
  addToBlacklist, // (placeId: string) => Promise<boolean>
  removeFromBlacklist // (placeId: string) => Promise<boolean> - also refetches list
}
```

### useAuth.ts Return Values (relevant for role checks)

```typescript
return {
  loggedIn, // Ref<boolean>
  user, // Ref<UserSession | null>
  loading, // Ref<boolean>
  login, // (credentials) => Promise<void>
  logout, // () => Promise<void>
  hasRole, // (roles: UserRole | UserRole[]) => boolean
  isAdmin // ComputedRef<boolean>
}
```

### useErrorToast.ts (complete)

```typescript
export const useErrorToast = () => {
  const toast = useToast()
  const { t } = useI18n()
  const showError = (errorMessage: string) => {
    toast.add({
      title: 'Error',
      description: t(errorMessage),
      closeIcon: true,
      color: 'error'
    })
  }
  return { showError }
}
```

### formatDate utility

Located at: `app/modules/shared/utils/date.ts`

```typescript
export const formatDate = (date: string | Date, locale: string = 'es-ES'): string => {
  if (!date) return '-'
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(date))
}
```

### maps/index.vue -- Where NAV-01 Button Goes

```vue
<DashboardSubMenu :title="t('mapsPage.subtitle')">
  <template #right>
    <div class="flex gap-2 md:hidden">
      <!-- Existing mobile toggle buttons -->
      <UButton v-if="!showMapMobile" label="Mapa" icon="i-heroicons-map" size="sm" ... />
      <UButton v-else label="Ver lista" icon="i-heroicons-list-bullet" size="sm" ... />
    </div>
    <!-- NAV-01: Add blacklist button here, OUTSIDE the md:hidden div -->
  </template>
</DashboardSubMenu>
```

### maps/[id].vue -- Where DETAIL-01 Button Goes

The detail page body has this structure inside `<div class="px-6 pb-10 pt-6 space-y-8">`:

1. `PlaceInfoSummary` (address, phone, rating, price cards)
2. `PlaceCommercialAssignment` (commercial assignment card)
3. `PlaceSelectCommercialModal`
4. `PlaceBentoGrid` (photo gallery)
5. Reviews + AI Chat grid

The blacklist card should go **after PlaceCommercialAssignment** and **before PlaceBentoGrid**, keeping action cards together before content sections.

### i18n Aggregation Pattern

File: `i18n/locales/es.ts`

```typescript
import maps from '../../app/modules/maps/ui/maps.es'
// ...
export default { auth, ...common, ...users, ...maps, ...ai }
```

The maps module strings are spread (`...maps`), so all keys from `maps.es.ts` become top-level. The `mapsPage` key in `maps.es.ts` becomes `mapsPage` in the final locale. New blacklist keys added inside `mapsPage` will be accessible as `t('mapsPage.blacklist.subtitle')`.

## State of the Art

| Old Approach                     | Current Approach                                       | When Changed   | Impact                                                   |
| -------------------------------- | ------------------------------------------------------ | -------------- | -------------------------------------------------------- |
| Nuxt UI v2 UTable (`:rows` prop) | Nuxt UI v3 UTable (`:data` + `:columns` with TanStack) | @nuxt/ui 3.0.0 | Column defs use TanStack Table API with render functions |
| USelect with `:options`          | USelect with `:items` + `value-key`                    | @nuxt/ui 3.0.0 | Prop names changed                                       |
| UPagination `:total` only        | UPagination `:total` + `:page-count`                   | @nuxt/ui 3.0.0 | Uses Reka UI PaginationRoot under the hood               |

## Open Questions

1. **Sort order UI**
   - What we know: useBlacklist exposes `orderFilter` as 'ASC' | 'DESC' for rating sort. The USelect needs items with labels.
   - What's unclear: Should this be a USelect dropdown or a toggle button? UsersTable has no sort control -- it uses backend defaults.
   - Recommendation: Use a USelect with two options (ascending/descending rating), matching the filter pattern already in UsersTable.

2. **Address filter UI**
   - What we know: useBlacklist exposes `addressFilter` ref, but the requirements only mention name search and type/sort filters.
   - What's unclear: Should address filter be exposed in the UI?
   - Recommendation: Do NOT add address filter UI for v1. The ref exists in the composable but requirements TABLE-03/TABLE-04 only specify name search, type filter, and sort order. Keep UI minimal.

3. **Blacklist page access control**
   - What we know: Both admin and commercial can access the blacklist. The composable auto-routes to the correct endpoint. The maps page has no role middleware.
   - What's unclear: Should the blacklist page have middleware restrictions?
   - Recommendation: No middleware needed -- both roles see their own blacklist. The composable handles role-based API routing. Follow maps/index.vue pattern (no `allowedRoles`).

## Sources

### Primary (HIGH confidence)

- `app/modules/users/ui/components/UsersTable.vue` -- complete table pattern
- `app/pages/(dashboard)/users.vue` -- page composition pattern
- `app/modules/shared/ui/components/dashboard/DashboardSubMenu.vue` -- sub-menu component
- `app/pages/(dashboard)/maps/index.vue` -- maps page with DashboardSubMenu
- `app/pages/(dashboard)/maps/[id].vue` -- place detail page structure
- `app/modules/maps/ui/composables/useBlacklist.ts` -- Phase 1 composable API
- `app/modules/maps/ui/maps.es.ts` -- i18n locale structure
- `i18n/locales/es.ts` -- locale aggregation pattern
- `app/modules/auth/ui/composables/useAuth.ts` -- role detection
- `app/modules/shared/ui/composables/useErrorToast.ts` -- error toast pattern
- `node_modules/@nuxt/ui/package.json` -- version 4.3.0 confirmed
- `node_modules/@nuxt/ui/dist/runtime/components/Table.vue.d.ts` -- UTable props (TanStack-based)
- `node_modules/@nuxt/ui/dist/runtime/components/Pagination.vue.d.ts` -- UPagination props (Reka-based)

### Secondary (MEDIUM confidence)

- `nuxt.config.ts` -- auto-import configuration for components and composables

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH -- all libraries already used in the codebase, versions confirmed from package.json and node_modules
- Architecture: HIGH -- direct pattern replication from existing UsersTable + users page
- Pitfalls: HIGH -- identified from analyzing actual component APIs and existing code patterns
- i18n: HIGH -- locale file structure and aggregation pattern confirmed from source

**Research date:** 2026-02-25
**Valid until:** 2026-03-25 (stable -- no pending upgrades or breaking changes)
