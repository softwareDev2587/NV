<template>
  <div class="flex flex-wrap items-center gap-2">
    <UInput
      v-model="client"
      icon="i-lucide-search"
      :placeholder="t('claims.incidents.filters.clientPlaceholder')"
      class="w-full max-w-sm"
    />
    <USelect
      v-model="status"
      :items="statusOptions"
      :placeholder="t('claims.incidents.filters.allStatuses')"
      value-key="value"
      class="w-48"
    />
    <UButton
      :label="t('claims.incidents.filters.onlyPending')"
      icon="i-lucide-clock"
      size="md"
      :color="onlyPending ? 'primary' : 'neutral'"
      :variant="onlyPending ? 'subtle' : 'outline'"
      :aria-pressed="onlyPending"
      @click="togglePending"
    />
    <ClearFiltersButton :count="activeFilters" @click="clearFilters" />
  </div>

  <UTable
    size="sm"
    :loading="loading"
    :data="incidents"
    :columns="columns"
    class="w-full"
    :meta="{ class: { tr: (row) => (row.original.status === 'pending' ? 'bg-warning/5' : '') } }"
    @select="onSelect"
  />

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
import type { TableColumn, TableRow } from '@nuxt/ui'
import type { Incident, IncidentStatus } from '~/modules/claims/domain'
import { formatDate } from '~/modules/shared/utils/date'
import IncidentStatusBadge from './IncidentStatusBadge.vue'

defineProps<{
  incidents: Incident[]
  loading: boolean
  page: number
  limit: number
  total: number
}>()

const client = defineModel<string>('client')
const status = defineModel<IncidentStatus | 'all'>('status')

const emit = defineEmits<{
  (e: 'update:page' | 'update:limit', value: number): void
}>()

const { t } = useI18n()

const activeFilters = computed(() => countActiveFilters([client.value, status.value]))

const clearFilters = () => {
  client.value = ''
  status.value = 'all'
}
const UAvatar = resolveComponent('UAvatar')
const NuxtLink = resolveComponent('NuxtLink')

const statusOptions = computed(() => [
  { label: t('claims.incidents.filters.allStatuses'), value: 'all' },
  { label: t('claims.incidents.statuses.pending'), value: 'pending' },
  { label: t('claims.incidents.statuses.in_progress'), value: 'in_progress' },
  { label: t('claims.incidents.statuses.rejected'), value: 'rejected' },
  { label: t('claims.incidents.statuses.closed'), value: 'closed' }
])

const onlyPending = computed(() => status.value === 'pending')

const togglePending = () => {
  status.value = onlyPending.value ? 'all' : 'pending'
}

const detailPath = (incident: Incident) => `/incidents/${incident.id}`

const onSelect = (event: Event, row: TableRow<Incident>) => {
  // El enlace del número gestiona su propia navegación (nueva pestaña, teclado)
  if ((event.target as HTMLElement | null)?.closest('a')) return
  navigateTo(detailPath(row.original))
}

const columns = computed<TableColumn<Incident>[]>(() => [
  {
    accessorKey: 'incidentNumber',
    header: t('claims.incidents.table.incidentNumber'),
    cell: ({ row }) =>
      h(
        NuxtLink,
        {
          to: detailPath(row.original),
          class: 'font-medium text-highlighted hover:underline'
        },
        () => row.original.incidentNumber
      )
  },
  {
    id: 'client',
    header: t('claims.incidents.table.client'),
    cell: ({ row }) => {
      const { name, businessName, cif, idClient } = row.original.client
      const detail = [businessName, cif].filter(Boolean).join(' · ')

      return h('div', { class: 'flex items-center gap-3' }, [
        h(UAvatar, { alt: name ?? businessName ?? '', size: 'sm' }),
        h('div', { class: 'min-w-0' }, [
          h('p', { class: 'font-medium text-highlighted truncate' }, name ?? businessName ?? '-'),
          h(
            'p',
            { class: 'text-xs text-muted truncate' },
            [t('claims.incidents.table.idClientValue', { id: idClient }), detail]
              .filter(Boolean)
              .join(' · ')
          )
        ])
      ])
    }
  },
  {
    accessorKey: 'client.phone',
    header: t('claims.incidents.table.phone'),
    cell: ({ row }) => {
      const phone = row.original.client.phone

      if (!phone) return h('span', {}, '-')

      return h('a', { href: `tel:${phone}`, class: 'hover:underline' }, phone)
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
