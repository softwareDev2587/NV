---
wave: 1
depends_on: []
files_modified:
  - app/modules/maps/ui/maps.es.ts (UPDATE)
  - app/modules/maps/ui/components/BlacklistTable.vue (CREATE)
  - app/pages/(dashboard)/maps/blacklist.vue (CREATE)
  - app/pages/(dashboard)/maps/index.vue (UPDATE)
requirements:
  - TABLE-01
  - TABLE-02
  - TABLE-03
  - TABLE-04
  - TABLE-05
  - TABLE-06
  - NAV-01
  - NAV-02
  - NAV-03
  - I18N-01
autonomous: true
---

## Goal

Users can navigate to a dedicated blacklist page from the maps header, see their blacklisted places in a paginated table with name search, type filter, and sort order controls, and remove places from the blacklist via an action button. All UI text is in Spanish. The blacklist page uses the same DashboardSubMenu + UDashboardPanel + table pattern as the users page.

## Tasks

<task id="A1" title="Add all blacklist i18n strings to maps.es.ts" req="I18N-01">
Update `app/modules/maps/ui/maps.es.ts` to add a `blacklist` key inside the `mapsPage` object, after the `commercial` key (before the closing `}` of `mapsPage`):

```ts
    blacklist: {
      subtitle: 'Lista negra',
      navButton: 'Lista negra',
      table: {
        name: 'Nombre',
        type: 'Tipo',
        address: 'Dirección',
        rating: 'Valoración',
        reviewCount: 'Reseñas',
        createdAt: 'Fecha de bloqueo',
        actions: 'Acciones',
        searchPlaceholder: 'Buscar por nombre...',
        allTypes: 'Todos los tipos',
        sortAsc: 'Valoración ascendente',
        sortDesc: 'Valoración descendente',
        empty: 'No hay lugares en la lista negra',
        removeSuccess: 'Lugar eliminado de la lista negra'
      },
      detail: {
        title: 'Lista negra',
        description: 'Añade este lugar a la lista negra para que no aparezca en los resultados de búsqueda.',
        addButton: 'Añadir a lista negra',
        addSuccess: 'Lugar añadido a la lista negra'
      }
    }
```

Place it after the `commercial` section's closing `}` and before `mapsPage`'s closing `}`. Add a comma after the `commercial` block's closing brace.

Key details:

- All strings are in Spanish with proper accents (á, é, í, ó, ú, ñ)
- `detail` keys will be consumed by Plan 02-B (place detail integration)
- `table` keys are consumed by BlacklistTable and the blacklist page
- `subtitle` is used by DashboardSubMenu on the blacklist page
- `navButton` is used by the navigation button on the maps index page
  </task>

<task id="A2" title="Create BlacklistTable component" req="TABLE-01,TABLE-02,TABLE-03,TABLE-04,TABLE-05,TABLE-06">
Create `app/modules/maps/ui/components/BlacklistTable.vue` following the exact UsersTable.vue pattern:

```vue
<template>
  <div class="flex items-center gap-2">
    <UInput
      v-model="inputSearch"
      icon="i-heroicons-magnifying-glass"
      :placeholder="t('mapsPage.blacklist.table.searchPlaceholder')"
      class="flex-1"
    />
    <USelect
      v-model="typeFilter"
      :items="typeOptions"
      :placeholder="t('mapsPage.blacklist.table.allTypes')"
      value-key="value"
      class="w-48"
    />
    <USelect
      v-model="orderFilter"
      :items="orderOptions"
      :placeholder="t('mapsPage.blacklist.table.sortDesc')"
      value-key="value"
      class="w-48"
    />
  </div>

  <UTable size="sm" :loading="loading" :data="items" :columns="columns" class="w-full" />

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
import type { BlacklistPlace } from '~/modules/maps/domain'
import { formatDate } from '~/modules/shared/utils/date'

const props = defineProps<{
  items: BlacklistPlace[]
  loading: boolean
  page: number
  limit: number
  total: number
}>()

const inputSearch = defineModel<string>('q')
const typeFilter = defineModel<string>('typeFilter')
const orderFilter = defineModel<'ASC' | 'DESC'>('orderFilter')

const emit = defineEmits<{
  (e: 'update:page', value: number): void
  (e: 'remove', place: BlacklistPlace): void
}>()

const { t } = useI18n()
const UBadge = resolveComponent('UBadge')
const UButton = resolveComponent('UButton')

const currentPage = computed({
  get: () => props.page,
  set: (value) => emit('update:page', value)
})

const typeOptions = computed(() => [{ label: t('mapsPage.blacklist.table.allTypes'), value: '' }])

const orderOptions = computed(() => [
  { label: t('mapsPage.blacklist.table.sortDesc'), value: 'DESC' },
  { label: t('mapsPage.blacklist.table.sortAsc'), value: 'ASC' }
])

const columns = computed<TableColumn<BlacklistPlace>[]>(() => [
  {
    accessorKey: 'name',
    header: t('mapsPage.blacklist.table.name'),
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.name)
  },
  {
    accessorKey: 'type',
    header: t('mapsPage.blacklist.table.type'),
    cell: ({ row }) => h(UBadge, { color: 'neutral', variant: 'subtle' }, () => row.original.type)
  },
  {
    accessorKey: 'address',
    header: t('mapsPage.blacklist.table.address'),
    cell: ({ row }) => h('span', { class: 'truncate max-w-xs' }, row.original.address)
  },
  {
    accessorKey: 'rating',
    header: t('mapsPage.blacklist.table.rating'),
    cell: ({ row }) => h('span', {}, row.original.rating?.toFixed(1) ?? '-')
  },
  {
    accessorKey: 'userRatingCount',
    header: t('mapsPage.blacklist.table.reviewCount'),
    cell: ({ row }) => h('span', {}, String(row.original.userRatingCount ?? 0))
  },
  {
    accessorKey: 'createdAt',
    header: t('mapsPage.blacklist.table.createdAt'),
    cell: ({ row }) => formatDate(row.original.createdAt)
  },
  {
    identifier: 'actions',
    header: t('mapsPage.blacklist.table.actions'),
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

Pattern notes:

- Follows UsersTable.vue exactly: template structure (filters → UTable → UPagination), script setup with resolveComponent, defineProps/defineModel/defineEmits, computed columns
- `defineModel` for `q`, `typeFilter`, `orderFilter` — matches UsersTable's `defineModel` for `q`, `roleFilter`, `statusFilter`
- `typeOptions` only has "all types" for now — the backend returns type strings but we don't have a fixed list. The composable's `typeFilter` ref accepts freeform strings, but the USelect provides the "all" reset option. More type options can be added in v2 if a types API is available
- `orderOptions` has DESC (default) and ASC for rating sorting
- `currentPage` computed get/set matches UsersTable exactly
- Actions column uses `identifier` (not `accessorKey`) matching UsersTable
- `formatDate` import from shared utils matches UsersTable
- Remove button emits `remove` event with the full `BlacklistPlace` object — the page handles the `removeFromBlacklist` call
  </task>

<task id="A3" title="Create blacklist page with navigation and composable wiring" req="NAV-02,NAV-03">
Create `app/pages/(dashboard)/maps/blacklist.vue` following the users.vue page pattern:

```vue
<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('mapsPage.blacklist.subtitle')">
          <template #left>
            <UButton icon="i-heroicons-chevron-left-20-solid" @click="navigateTo('/maps')" />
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
import type { BlacklistPlace } from '~/modules/maps/domain'

definePageMeta({
  layout: 'dashboard'
})

const { t } = useI18n()
const toast = useToast()

useHead({
  title: t('mapsPage.blacklist.subtitle')
})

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

const handleRemove = async (place: BlacklistPlace) => {
  const success = await removeFromBlacklist(place.id)
  if (success) {
    toast.add({
      title: t('mapsPage.blacklist.table.removeSuccess'),
      color: 'success'
    })
  }
}

onMounted(() => {
  fetchBlacklist()
})
</script>
```

Pattern notes:

- Follows `users.vue` page pattern exactly: `UDashboardPanel` with `#header` (DashboardSubMenu) and `#body` (table component)
- `definePageMeta({ layout: 'dashboard' })` — no `middleware: ['role']` or `allowedRoles` since both admin and commercial access the blacklist (composable routes to correct API)
- DashboardSubMenu `#left` slot has back button using `navigateTo('/maps')` — matches `maps/[id].vue` back navigation pattern
- `handleRemove` calls `removeFromBlacklist(place.id)` and shows success toast — error is already handled inside the composable via `useErrorToast`
- `onMounted` calls `fetchBlacklist()` — required because the composable does NOT auto-fetch (matches `useUsers` + `users.vue` pattern)
- `@update:page` handler sets `page` then calls `fetchBlacklist()` — matches `users.vue` pagination pattern exactly
- All v-model bindings wire BlacklistTable's defineModel fields to composable refs
- File-based routing: this file at `app/pages/(dashboard)/maps/blacklist.vue` creates route `/maps/blacklist` automatically
  </task>

<task id="A4" title="Add blacklist navigation button to maps index page" req="NAV-01">
Update `app/pages/(dashboard)/maps/index.vue` to add a blacklist navigation button in the DashboardSubMenu `#right` slot, **after** the existing `md:hidden` div (so it's visible on all screen sizes).

Replace the existing `<template #right>` block:

```vue
<template #right>
  <div class="flex gap-2 md:hidden">
    <UButton
      v-if="!showMapMobile"
      label="Mapa"
      icon="i-heroicons-map"
      size="sm"
      @click="showMapMobile = true"
    />
    <UButton
      v-else
      label="Ver lista"
      icon="i-heroicons-list-bullet"
      size="sm"
      @click="showMapMobile = false"
    />
  </div>
</template>
```

With this updated version that adds the blacklist button:

```vue
<template #right>
  <div class="flex gap-2">
    <UButton
      :label="t('mapsPage.blacklist.navButton')"
      icon="i-heroicons-no-symbol"
      size="sm"
      color="neutral"
      variant="ghost"
      @click="navigateTo('/maps/blacklist')"
    />
    <UButton
      v-if="!showMapMobile"
      label="Mapa"
      icon="i-heroicons-map"
      size="sm"
      class="md:hidden"
      @click="showMapMobile = true"
    />
    <UButton
      v-else
      label="Ver lista"
      icon="i-heroicons-list-bullet"
      size="sm"
      class="md:hidden"
      @click="showMapMobile = false"
    />
  </div>
</template>
```

Key changes:

- Outer `div` no longer has `md:hidden` — it wraps all buttons including the blacklist one which should be visible on all screen sizes
- Blacklist button is the first child — always visible, uses `color="neutral" variant="ghost"` to not compete visually with the primary map toggle buttons
- Mobile toggle buttons get `class="md:hidden"` individually instead of wrapping div — preserves the existing mobile-only behavior
- Uses `navigateTo('/maps/blacklist')` for programmatic navigation
- Uses `i-heroicons-no-symbol` icon (prohibition/block symbol)
  </task>

## Verification

```
CHECK: maps.es.ts has mapsPage.blacklist.subtitle, navButton, table.*, detail.* keys — all in Spanish with accents
CHECK: BlacklistTable.vue has UInput with v-model="inputSearch" and defineModel<string>('q')
CHECK: BlacklistTable.vue has USelect for typeFilter with allTypes placeholder
CHECK: BlacklistTable.vue has USelect for orderFilter with DESC/ASC options
CHECK: BlacklistTable.vue has UTable with :data="items" :columns="columns" :loading="loading"
CHECK: BlacklistTable.vue has UPagination with v-model="currentPage" :page-count="limit" :total="total"
CHECK: BlacklistTable.vue columns array has 7 entries: name, type, address, rating, userRatingCount, createdAt, actions
CHECK: BlacklistTable.vue actions column uses identifier (not accessorKey) and emits 'remove' with BlacklistPlace
CHECK: BlacklistTable.vue uses resolveComponent('UBadge') and resolveComponent('UButton') at setup scope
CHECK: blacklist.vue page has definePageMeta({ layout: 'dashboard' }) with NO role middleware
CHECK: blacklist.vue page has DashboardSubMenu with #left back button using navigateTo('/maps')
CHECK: blacklist.vue page wires all composable refs to BlacklistTable via props and v-model
CHECK: blacklist.vue page @update:page sets page then calls fetchBlacklist()
CHECK: blacklist.vue page handleRemove calls removeFromBlacklist and shows success toast
CHECK: blacklist.vue page calls fetchBlacklist() in onMounted
CHECK: maps/index.vue has blacklist UButton with navigateTo('/maps/blacklist') in DashboardSubMenu #right
CHECK: maps/index.vue mobile toggle buttons retain md:hidden behavior (moved to individual buttons)
CHECK: TypeScript compiles without errors (run: npx nuxi typecheck or npx vue-tsc --noEmit)
```

## must_haves

- All blacklist i18n strings in maps.es.ts under mapsPage.blacklist (table + detail sections)
- BlacklistTable.vue following UsersTable pattern: UInput search, USelect type/order filters, UTable with TanStack columns, UPagination
- 7 table columns: name (font-medium), type (UBadge), address (truncated), rating (1 decimal), userRatingCount, createdAt (formatDate), actions (trash UButton)
- blacklist.vue page at app/pages/(dashboard)/maps/blacklist.vue with dashboard layout
- Back button in DashboardSubMenu #left slot navigating to /maps
- Page wires useBlacklist composable to BlacklistTable via props/v-model/events
- handleRemove shows success toast after removeFromBlacklist
- fetchBlacklist called in onMounted
- Navigation button in maps/index.vue DashboardSubMenu #right slot with i-heroicons-no-symbol icon
