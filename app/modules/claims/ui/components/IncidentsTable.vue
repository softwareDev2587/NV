<template>
  <div class="flex flex-wrap items-center gap-2">
    <UInput
      v-model="client"
      icon="i-heroicons-magnifying-glass"
      :placeholder="t('claims.incidents.filters.clientPlaceholder')"
      class="w-72"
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
const status = defineModel<IncidentStatus | 'all'>('status')

const emit = defineEmits<{
  (e: 'update:page', value: number): void
}>()

const { t } = useI18n()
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
    accessorKey: 'incidentNumber',
    header: t('claims.incidents.table.incidentNumber'),
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.incidentNumber)
  },
  {
    accessorKey: 'client.idClient',
    header: t('claims.incidents.table.idClient')
  },
  {
    accessorKey: 'client.name',
    header: t('claims.incidents.table.name'),
    cell: ({ row }) => {
      return h('div', { class: 'flex items-center gap-3' }, [
        h(UAvatar, {
          alt: row.original.client.name ?? row.original.client.businessName ?? '',
          size: 'sm'
        }),
        h('span', { class: 'font-medium' }, row.original.client.name ?? '-')
      ])
    }
  },
  {
    accessorKey: 'client.businessName',
    header: t('claims.incidents.table.businessName'),
    cell: ({ row }) => row.original.client.businessName ?? '-'
  },
  {
    accessorKey: 'client.cif',
    header: t('claims.incidents.table.cif'),
    cell: ({ row }) => row.original.client.cif ?? '-'
  },
  {
    accessorKey: 'client.phone',
    header: t('claims.incidents.table.phone'),
    cell: ({ row }) => {
      const phone = row.original.client.phone

      if (!phone) return h('span', {}, '-')

      return h(
        'a',
        {
          href: `tel:${phone}`,
          class: 'hover:underline'
        },
        phone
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
  }
])
</script>
