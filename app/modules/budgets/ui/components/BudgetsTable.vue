<template>
  <div class="flex items-center gap-2">
    <UInput
      v-model="inputSearch"
      icon="i-lucide-search"
      :placeholder="t('budgets.list.searchPlaceholder')"
      class="flex-1"
    />
    <USelect
      v-model="statusFilter"
      :items="statusOptions"
      :placeholder="t('budgets.list.status.all')"
      value-key="value"
      class="w-48"
    />
    <ClearFiltersButton :count="activeFilters" @click="clearFilters" />
  </div>

  <p v-if="openingId" class="sr-only" role="status">{{ t('budgets.list.openingPreview') }}</p>

  <UTable
    size="sm"
    :loading="loading"
    :data="budgets"
    :columns="columns"
    :meta="tableMeta"
    :aria-busy="!!openingId"
    class="w-full"
    :ui="{ tr: 'cursor-pointer hover:bg-elevated/50' }"
    @select="onSelect"
  >
    <template #empty>
      {{ t('budgets.list.empty') }}
    </template>
  </UTable>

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
import type { BudgetListItem, BudgetStatus } from '~/modules/budgets/domain'
import { formatInputDate } from '~/modules/shared/utils/date'

const props = defineProps<{
  budgets: BudgetListItem[]
  loading: boolean
  page: number
  limit: number
  total: number
  // Presupuesto cuyo PDF se está generando: bloquea el resto de clics
  openingId?: string | null
}>()

const inputSearch = defineModel<string>('q')
const statusFilter = defineModel<BudgetStatus | 'all'>('statusFilter')

const emit = defineEmits<{
  (e: 'update:page' | 'update:limit', value: number): void
  (e: 'select', budget: BudgetListItem): void
}>()

const { t } = useI18n()

const activeFilters = computed(() => countActiveFilters([inputSearch.value, statusFilter.value]))

const clearFilters = () => {
  inputSearch.value = ''
  statusFilter.value = 'all'
}
const UBadge = resolveComponent('UBadge')
const UIcon = resolveComponent('UIcon')

const onSelect = (_event: Event, row: { original: BudgetListItem }) => {
  if (props.openingId) return
  emit('select', row.original)
}

// Mientras se genera un PDF ninguna fila es clicable; la que se abre queda atenuada.
const tableMeta = computed(() => ({
  class: {
    tr: (row: { original: BudgetListItem }) => {
      if (!props.openingId) return ''
      return row.original.id === props.openingId
        ? 'pointer-events-none opacity-60'
        : 'pointer-events-none cursor-wait'
    }
  }
}))

const statusOptions = computed(() => [
  { label: t('budgets.list.status.all'), value: 'all' },
  { label: t('budgets.list.status.active'), value: 'active' },
  { label: t('budgets.list.status.expired'), value: 'expired' }
])

const STATUS_COLORS: Record<BudgetStatus, 'success' | 'neutral'> = {
  active: 'success',
  expired: 'neutral'
}

const columns = computed<TableColumn<BudgetListItem>[]>(() => [
  {
    accessorKey: 'number',
    header: t('budgets.list.columns.number'),
    cell: ({ row }) =>
      h('span', { class: 'flex items-center gap-2 font-bold' }, [
        row.original.id === props.openingId
          ? h(UIcon, { name: 'i-lucide-loader-circle', class: 'size-4 animate-spin' })
          : null,
        row.original.number
      ])
  },
  {
    accessorKey: 'clientName',
    header: t('budgets.list.columns.client'),
    cell: ({ row }) => row.original.clientName ?? t('budgets.list.pendingClient')
  },
  {
    accessorKey: 'date',
    header: t('budgets.list.columns.date'),
    cell: ({ row }) => formatInputDate(row.original.date)
  },
  {
    accessorKey: 'validUntil',
    header: t('budgets.list.columns.validUntil'),
    cell: ({ row }) => formatInputDate(row.original.validUntil)
  },
  {
    id: 'commercial',
    header: t('budgets.list.columns.commercial'),
    cell: ({ row }) => row.original.commercial.fullName
  },
  {
    accessorKey: 'status',
    header: t('budgets.list.columns.status'),
    cell: ({ row }) =>
      h(UBadge, { color: STATUS_COLORS[row.original.status], variant: 'subtle' }, () =>
        t(`budgets.list.status.${row.original.status}`)
      )
  }
])
</script>
