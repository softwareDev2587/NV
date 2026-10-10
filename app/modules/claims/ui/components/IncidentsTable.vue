<template>
  <div class="flex flex-wrap items-center gap-2">
    <UInput
      v-model="client"
      icon="i-heroicons-magnifying-glass"
      :placeholder="t('claims.incidents.filters.clientPlaceholder')"
      class="w-52"
    />
    <UInput
      v-model="phoneNumber"
      :placeholder="t('claims.incidents.filters.phonePlaceholder')"
      class="w-44"
    />
    <UInput
      v-model="dateFrom"
      type="date"
      :placeholder="t('claims.incidents.filters.dateFrom')"
      class="w-40"
    />
    <UInput
      v-model="dateTo"
      type="date"
      :placeholder="t('claims.incidents.filters.dateTo')"
      class="w-40"
    />
    <USelect
      v-model="status"
      :items="statusOptions"
      :placeholder="t('claims.incidents.filters.allStatuses')"
      value-key="value"
      class="w-48"
    />
  </div>

  <UTable
    size="sm"
    :loading="loading"
    :data="incidents"
    :columns="columns"
    class="w-full"
    @select="onSelect"
  />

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
import type { TableColumn, TableRow } from '@nuxt/ui'
import type { Incident, IncidentStatus } from '~/modules/claims/domain'
import { formatDate } from '~/modules/shared/utils/date'
import IncidentStatusBadge from './IncidentStatusBadge.vue'

const props = defineProps<{
  incidents: Incident[]
  loading: boolean
  page: number
  limit: number
  total: number
}>()

const client = defineModel<string>('client')
const phoneNumber = defineModel<string>('phoneNumber')
const dateFrom = defineModel<string>('dateFrom')
const dateTo = defineModel<string>('dateTo')
const status = defineModel<IncidentStatus | 'all'>('status')

const emit = defineEmits<{
  (e: 'update:page', value: number): void
}>()

const { t } = useI18n()
const UButton = resolveComponent('UButton')
const UAvatar = resolveComponent('UAvatar')

const currentPage = computed({
  get: () => props.page,
  set: (value) => emit('update:page', value)
})

const statusOptions = computed(() => [
  { label: t('claims.incidents.filters.allStatuses'), value: 'all' },
  { label: t('claims.incidents.statuses.pending'), value: 'pending' },
  { label: t('claims.incidents.statuses.in_progress'), value: 'in_progress' },
  { label: t('claims.incidents.statuses.rejected'), value: 'rejected' },
  { label: t('claims.incidents.statuses.closed'), value: 'closed' }
])

const goToDetail = (incident: Incident) => {
  navigateTo(`/incidents/${incident.id}`)
}

const onSelect = (_event: Event, row: TableRow<Incident>) => {
  goToDetail(row.original)
}

const columns = computed<TableColumn<Incident>[]>(() => [
  {
    accessorKey: 'clientName',
    header: t('claims.incidents.table.client'),
    cell: ({ row }) => {
      return h('div', { class: 'flex items-center gap-3' }, [
        h(UAvatar, {
          alt: row.original.clientName,
          size: 'sm'
        }),
        h('span', { class: 'font-medium' }, row.original.clientName)
      ])
    }
  },
  {
    accessorKey: 'clientPhoneNumber',
    header: t('claims.incidents.table.phoneNumber'),
    cell: ({ row }) => {
      const phoneNumber = row.getValue('clientPhoneNumber') as string
      return h(
        'a',
        {
          href: `tel:${phoneNumber}`,
          class: 'hover:underline'
        },
        phoneNumber
      )
    }
  },
  {
    accessorKey: 'createdAt',
    header: t('claims.incidents.table.createdAt'),
    cell: ({ row }) => formatDate(row.getValue('createdAt'))
  },
  {
    accessorKey: 'status',
    header: t('claims.incidents.table.status'),
    cell: ({ row }) => h(IncidentStatusBadge, { status: row.original.status })
  },
  {
    id: 'chevron',
    // El header vacío ('') produce hydration mismatch: se usa un span accesible
    header: () => h('span', { class: 'sr-only' }, t('claims.incidents.table.open')),
    cell: ({ row }) => {
      return h(UButton, {
        icon: 'i-lucide-chevron-right',
        size: 'sm',
        color: 'neutral',
        variant: 'ghost',
        'aria-label': t('claims.incidents.table.open'),
        onClick: () => goToDetail(row.original)
      })
    }
  }
])
</script>
