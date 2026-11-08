<template>
  <div class="flex flex-wrap items-center gap-2">
    <UInput
      v-model="filters.idClient"
      icon="i-lucide-search"
      type="number"
      min="1"
      step="1"
      :placeholder="t('clientsTable.idClient')"
      class="w-28"
    />
    <UInput v-model="filters.name" :placeholder="t('clientsTable.name')" class="w-44" />
    <UInput
      v-model="filters.businessName"
      :placeholder="t('clientsTable.businessName')"
      class="w-44"
    />
    <UInput v-model="filters.cif" :placeholder="t('clientsTable.cif')" class="w-32" />
    <UInput v-model="filters.phone" :placeholder="t('clientsTable.phone')" class="w-36" />
    <UInput v-model="filters.address" :placeholder="t('clientsTable.address')" class="w-44" />
    <UInput v-model="filters.townName" :placeholder="t('clientsTable.townName')" class="w-36" />
    <UInput
      v-model="filters.provinceName"
      :placeholder="t('clientsTable.provinceName')"
      class="w-36"
    />
    <UInput v-model="filters.postalCode" :placeholder="t('clientsTable.postalCode')" class="w-32" />
    <UInput
      v-model="filters.countryName"
      :placeholder="t('clientsTable.countryName')"
      class="w-36"
    />
    <ClearFiltersButton :count="activeFilters" @click="clearFilters" />
  </div>

  <UTable size="sm" :loading="loading" :data="clients" :columns="columns" class="w-full" />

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
import { h, computed } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { Client } from '~/modules/clients/domain'

const props = defineProps<{
  clients: Client[]
  loading: boolean
  page: number
  limit: number
  total: number
  filters: {
    idClient: string
    name: string
    businessName: string
    cif: string
    phone: string
    address: string
    townName: string
    provinceName: string
    postalCode: string
    countryName: string
  }
}>()

const emit = defineEmits<{
  (e: 'update:page' | 'update:limit', value: number): void
  (e: 'clear:filters'): void
}>()

const { t } = useI18n()

const activeFilters = computed(() => countActiveFilters(Object.values(props.filters)))

const clearFilters = () => emit('clear:filters')

const filters = computed(() => props.filters)

const columns = computed<TableColumn<Client>[]>(() => [
  {
    accessorKey: 'idClient',
    header: t('clientsTable.idClient')
  },
  {
    accessorKey: 'name',
    header: t('clientsTable.name')
  },
  {
    accessorKey: 'businessName',
    header: t('clientsTable.businessName')
  },
  {
    accessorKey: 'billing',
    header: t('clientsTable.billing'),
    cell: ({ row }) => {
      const billing = row.getValue('billing') as number | null
      if (billing == null) return h('span', '-')
      return h('span', billing.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' }))
    }
  },
  {
    accessorKey: 'phone',
    header: t('clientsTable.phone'),
    cell: ({ row }) => {
      const phone = row.getValue('phone') as string | null
      if (!phone) return h('span', '-')
      return h('a', { href: `tel:${phone}`, class: 'hover:underline' }, phone)
    }
  },
  {
    accessorKey: 'address',
    header: t('clientsTable.address')
  },
  {
    accessorKey: 'townName',
    header: t('clientsTable.townName')
  },
  {
    accessorKey: 'provinceName',
    header: t('clientsTable.provinceName')
  },
  {
    accessorKey: 'cif',
    header: t('clientsTable.cif')
  },
  {
    accessorKey: 'postalCode',
    header: t('clientsTable.postalCode')
  },
  {
    accessorKey: 'countryName',
    header: t('clientsTable.countryName')
  },
  {
    accessorKey: 'type',
    header: t('clientsTable.type'),
    cell: ({ row }) => {
      const type = row.getValue('type') as string | null
      if (!type) return h('span', '-')
      return h(
        'span',
        {
          class:
            'inline-flex items-center rounded-full bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700 ring-1 ring-inset ring-primary-600/20'
        },
        type
      )
    }
  }
])
</script>
