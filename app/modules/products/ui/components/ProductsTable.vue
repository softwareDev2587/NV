<template>
  <div class="flex flex-wrap items-center gap-2">
    <UInput
      v-model="reference"
      icon="i-lucide-search"
      :placeholder="t('productsTable.reference')"
      class="w-36"
    />
    <UInput v-model="description" :placeholder="t('productsTable.description')" class="w-52" />
    <UInput
      v-model="shortDescription"
      :placeholder="t('productsTable.shortDescription')"
      class="w-48"
    />
    <UInput v-model="format" :placeholder="t('productsTable.format')" class="w-32" />
    <UInput v-model="formatTPV" :placeholder="t('productsTable.formatTPV')" class="w-36" />
    <ClearFiltersButton :count="activeFilters" @click="clearFilters" />
  </div>

  <UTable size="sm" :loading="loading" :data="products" :columns="columns" class="w-full" />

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
import { computed, h } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { Product } from '~/modules/products/domain'

defineProps<{
  products: Product[]
  loading: boolean
  page: number
  limit: number
  total: number
}>()

const reference = defineModel<string>('reference', { required: true })
const description = defineModel<string>('description', { required: true })
const shortDescription = defineModel<string>('shortDescription', { required: true })
const format = defineModel<string>('format', { required: true })
const formatTPV = defineModel<string>('formatTPV', { required: true })

const emit = defineEmits<{
  (e: 'update:page' | 'update:limit', value: number): void
}>()

const { t } = useI18n()

const activeFilters = computed(() =>
  countActiveFilters([
    reference.value,
    description.value,
    shortDescription.value,
    format.value,
    formatTPV.value
  ])
)

const clearFilters = () => {
  reference.value = ''
  description.value = ''
  shortDescription.value = ''
  format.value = ''
  formatTPV.value = ''
}

const displayText = (value: string | null) => value?.trim() || '-'
const displayNumber = (value: number | null) => value?.toString() ?? '-'
const formatProductDate = (value: string) =>
  new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(value))

const columns = computed<TableColumn<Product>[]>(() => [
  {
    accessorKey: 'reference',
    header: t('productsTable.reference')
  },
  {
    accessorKey: 'description',
    header: t('productsTable.description'),
    cell: ({ row }) => h('span', displayText(row.original.description))
  },
  {
    accessorKey: 'shortDescription',
    header: t('productsTable.shortDescription'),
    cell: ({ row }) => h('span', displayText(row.original.shortDescription))
  },
  {
    accessorKey: 'format',
    header: t('productsTable.format'),
    cell: ({ row }) => h('span', displayText(row.original.format))
  },
  {
    accessorKey: 'formatTPV',
    header: t('productsTable.formatTPV'),
    cell: ({ row }) => h('span', displayText(row.original.formatTPV))
  },
  {
    accessorKey: 'family',
    header: t('productsTable.family'),
    cell: ({ row }) => h('span', row.original.family?.name ?? t('productsTable.noFamily'))
  },
  {
    accessorKey: 'idSupplier',
    header: t('productsTable.idSupplier'),
    cell: ({ row }) => h('span', displayNumber(row.original.idSupplier))
  },
  {
    accessorKey: 'idIva',
    header: t('productsTable.idIva'),
    cell: ({ row }) => h('span', displayNumber(row.original.idIva))
  },
  {
    accessorKey: 'stCant',
    header: t('productsTable.stCant'),
    cell: ({ row }) => h('span', displayNumber(row.original.stCant))
  },
  {
    accessorKey: 'stCantKg',
    header: t('productsTable.stCantKg'),
    cell: ({ row }) => h('span', displayNumber(row.original.stCantKg))
  },
  {
    accessorKey: 'createdAt',
    header: t('productsTable.createdAt'),
    cell: ({ row }) => h('span', formatProductDate(row.original.createdAt))
  },
  {
    accessorKey: 'updatedAt',
    header: t('productsTable.updatedAt'),
    cell: ({ row }) => h('span', formatProductDate(row.original.updatedAt))
  }
])
</script>
