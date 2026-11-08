<template>
  <div class="flex items-center gap-2">
    <UInput
      v-model="inputSearch"
      icon="i-lucide-search"
      :placeholder="t('commercialManagementTable.filters.searchPlaceholder')"
      class="flex-1"
    />
    <USelect
      v-model="statusFilter"
      :items="statusOptions"
      :placeholder="t('commercialManagementTable.filters.allStatuses')"
      value-key="value"
      class="w-48"
    />
    <ClearFiltersButton :count="activeFilters" @click="clearFilters" />
  </div>

  <UTable size="sm" :loading="loading" :data="places" :columns="columns" class="w-full" />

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
import type { CommercialPlace } from '~/modules/commercial-management/domain'
import { formatDate } from '~/modules/shared/utils/date'

const props = defineProps<{
  places: CommercialPlace[]
  loading: boolean
  page: number
  limit: number
  total: number
  statuses: string[]
}>()

const inputSearch = defineModel<string>('q')
const statusFilter = defineModel<string>('statusFilter')

const emit = defineEmits<{
  (e: 'update:page' | 'update:limit', value: number): void
  (e: 'select:place', place: CommercialPlace): void
}>()

const { t } = useI18n()

const activeFilters = computed(() => countActiveFilters([inputSearch.value, statusFilter.value]))

const clearFilters = () => {
  inputSearch.value = ''
  statusFilter.value = 'all'
}
const UBadge = resolveComponent('UBadge')

const statusOptions = computed(() => [
  { label: t('commercialManagementTable.filters.allStatuses'), value: 'all' },
  ...props.statuses.map((status) => ({
    label: t(`commercialStatuses.${status}`),
    value: status
  }))
])

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    UNCONTACTED: 'neutral',
    VISITED: 'info',
    IN_NEGOTIATION: 'warning',
    CLOSED: 'success'
  }
  return colors[status] || 'neutral'
}

const truncateAddress = (address: string, maxLength = 40) => {
  if (!address) return '-'
  return address.length > maxLength ? `${address.substring(0, maxLength)}...` : address
}

const columns = computed<TableColumn<CommercialPlace>[]>(() => [
  {
    accessorKey: 'name',
    header: t('commercialManagementTable.name'),
    cell: ({ row }) => {
      return h(
        'div',
        {
          class: 'cursor-pointer',
          onClick: () => emit('select:place', row.original)
        },
        [
          h('span', { class: 'font-medium block' }, row.original.name),
          h(
            'span',
            { class: 'text-xs text-(--ui-text-dimmed)' },
            truncateAddress(row.original.address)
          )
        ]
      )
    }
  },
  {
    accessorKey: 'commercial',
    header: t('commercialManagementTable.commercial'),
    cell: ({ row }) => {
      const commercial = row.original.commercial
      if (!commercial) {
        return h(
          'span',
          { class: 'text-(--ui-text-dimmed) italic' },
          t('commercialManagementTable.noCommercial')
        )
      }
      return h('span', {}, commercial.fullName)
    }
  },
  {
    accessorKey: 'commercialStatus',
    header: t('commercialManagementTable.commercialStatus'),
    cell: ({ row }) => {
      const status = row.original.commercialStatus
      return h(UBadge, { color: getStatusColor(status), variant: 'subtle' }, () =>
        t(`commercialStatuses.${status}`)
      )
    }
  },
  {
    accessorKey: 'lastInteractionAt',
    header: t('commercialManagementTable.lastInteractionAt'),
    cell: ({ row }) => {
      const date = row.original.lastInteractionAt
      return date ? formatDate(date) : h('span', { class: 'text-(--ui-text-dimmed)' }, '-')
    }
  }
])
</script>
