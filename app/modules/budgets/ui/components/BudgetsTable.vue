<template>
  <div class="flex items-center gap-2">
    <UInput
      v-model="inputSearch"
      icon="i-heroicons-magnifying-glass"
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
  </div>

  <UTable
    size="sm"
    :loading="loading"
    :data="budgets"
    :columns="columns"
    class="w-full"
    :ui="{ tr: 'cursor-pointer hover:bg-elevated/50' }"
    @select="(_event, row) => emit('select', row.original)"
  >
    <template #empty>
      {{ t('budgets.list.empty') }}
    </template>
  </UTable>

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
import type { BudgetListItem, BudgetStatus } from '~/modules/budgets/domain'
import { formatInputDate } from '~/modules/shared/utils/date'

const props = defineProps<{
  budgets: BudgetListItem[]
  loading: boolean
  page: number
  limit: number
  total: number
}>()

const inputSearch = defineModel<string>('q')
const statusFilter = defineModel<BudgetStatus | 'all'>('statusFilter')

const emit = defineEmits<{
  (e: 'update:page', value: number): void
  (e: 'select', budget: BudgetListItem): void
}>()

const { t } = useI18n()
const UBadge = resolveComponent('UBadge')

const currentPage = computed({
  get: () => props.page,
  set: (value) => emit('update:page', value)
})

const statusOptions = computed(() => [
  { label: t('budgets.list.status.all'), value: 'all' },
  { label: t('budgets.list.status.in_progress'), value: 'in_progress' },
  { label: t('budgets.list.status.finished'), value: 'finished' }
])

const STATUS_COLORS: Record<BudgetStatus, 'success' | 'neutral'> = {
  in_progress: 'success',
  finished: 'neutral'
}

const columns = computed<TableColumn<BudgetListItem>[]>(() => [
  {
    accessorKey: 'number',
    header: t('budgets.list.columns.number'),
    cell: ({ row }) => h('span', { class: 'font-bold' }, row.original.number)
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
