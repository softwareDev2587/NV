<template>
  <UCard :ui="{ body: 'flex flex-col gap-3' }">
    <h2 class="font-semibold">{{ t('budgets.catalog.title') }}</h2>

    <UInput
      v-model="description"
      icon="i-lucide-search"
      :placeholder="t('budgets.catalog.searchPlaceholder')"
      class="w-full"
    />
    <USelect v-model="categoryId" :items="categoryOptions" value-key="value" class="w-full" />

    <ul ref="list" class="-mx-1 flex max-h-96 flex-col gap-2 overflow-y-auto px-1 lg:max-h-[60vh]">
      <BudgetCatalogItem
        v-for="product in products"
        :key="product.id"
        :product="product"
        :added="addedProductIds.has(product.id)"
        @add="emit('add', $event)"
      />

      <li v-if="loading" class="flex justify-center py-2">
        <UIcon name="i-lucide-loader-circle" class="text-muted size-5 animate-spin" />
      </li>
      <li v-else-if="!products.length" class="text-muted py-6 text-center text-sm">
        {{ t('budgets.catalog.empty') }}
      </li>
    </ul>
  </UCard>
</template>

<script setup lang="ts">
import { useInfiniteScroll } from '@vueuse/core'
import { capitalizeWords } from '~/modules/shared/utils/text'
import { PRODUCT_FAMILY_NONE } from '~/modules/products/domain'
import type { BudgetCatalogProduct } from '../../domain'
import { ALL_CATEGORIES } from '../composables/useBudgetCatalog'

defineProps<{
  addedProductIds: Set<string>
}>()

const emit = defineEmits<{
  (e: 'add', product: BudgetCatalogProduct): void
}>()

const { t } = useI18n()
const {
  products,
  categories,
  description,
  categoryId,
  loading,
  hasMore,
  fetchCatalog,
  fetchCategories,
  loadMore
} = useBudgetCatalog()

const categoryOptions = computed(() => [
  { label: t('budgets.catalog.allCategories'), value: ALL_CATEGORIES },
  ...categories.value.map((category) => ({
    label: capitalizeWords(category.name),
    value: category.id
  })),
  { label: t('budgets.catalog.noCategory'), value: PRODUCT_FAMILY_NONE }
])

const list = useTemplateRef('list')

useInfiniteScroll(list, loadMore, {
  distance: 10,
  canLoadMore: () => hasMore.value && !loading.value
})

onMounted(() => Promise.all([fetchCatalog(), fetchCategories()]))
</script>
