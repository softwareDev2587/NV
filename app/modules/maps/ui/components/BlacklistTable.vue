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

const typeOptions = computed(() => [
  { label: t('mapsPage.blacklist.table.allTypes'), value: '' }
])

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
    cell: ({ row }) =>
      h(UBadge, { color: 'neutral', variant: 'subtle' }, () => row.original.type)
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
