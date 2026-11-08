<template>
  <div class="flex items-center gap-2">
    <UInput
      v-model="inputSearch"
      icon="i-lucide-search"
      :placeholder="t('mapsPage.blacklist.table.searchPlaceholder')"
      class="flex-1"
    />
    <USelect
      v-model="orderFilter"
      :items="orderOptions"
      :placeholder="t('mapsPage.blacklist.table.sortDesc')"
      value-key="value"
      class="w-48"
    />
    <ClearFiltersButton :count="activeFilters" @click="clearFilters" />
  </div>

  <UTable size="sm" :loading="loading" :data="items" :columns="columns" class="w-full" />

  <TablePagination
    :page="page"
    :limit="limit"
    :total="total"
    @update:page="(p) => emit('update:page', p)"
    @update:limit="(l) => emit('update:limit', l)"
  />
</template>

<script setup lang="ts">
import { countActiveFilters } from '~/modules/shared/utils/filters'
import { h, resolveComponent, computed } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { BlacklistPlace } from '~/modules/maps/domain'
import { formatDate } from '~/modules/shared/utils/date'

defineProps<{
  items: BlacklistPlace[]
  loading: boolean
  page: number
  limit: number
  total: number
}>()

const inputSearch = defineModel<string>('q')
const orderFilter = defineModel<'ASC' | 'DESC'>('orderFilter')

const emit = defineEmits<{
  (e: 'update:page' | 'update:limit', value: number): void
  (e: 'remove' | 'view', place: BlacklistPlace): void
}>()

const { t } = useI18n()

const activeFilters = computed(() => countActiveFilters([inputSearch.value]))

const clearFilters = () => {
  inputSearch.value = ''
}
const UButton = resolveComponent('UButton')

const orderOptions = computed(() => [
  { label: t('mapsPage.blacklist.table.sortDesc'), value: 'DESC' },
  { label: t('mapsPage.blacklist.table.sortAsc'), value: 'ASC' }
])

const columns = computed<TableColumn<BlacklistPlace>[]>(() => [
  {
    accessorKey: 'name',
    header: t('mapsPage.blacklist.table.name'),
    cell: ({ row }) =>
      h(
        'span',
        {
          class: 'font-medium text-primary cursor-pointer hover:underline',
          onClick: () => emit('view', row.original)
        },
        row.original.name
      )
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
      return h('div', { class: 'flex items-center gap-1' }, [
        h(UButton, {
          icon: 'i-lucide-eye',
          size: 'sm',
          color: 'neutral',
          variant: 'ghost',
          onClick: () => emit('view', row.original)
        }),
        h(UButton, {
          icon: 'i-lucide-trash',
          size: 'sm',
          color: 'error',
          variant: 'ghost',
          onClick: () => emit('remove', row.original)
        })
      ])
    }
  }
])
</script>
