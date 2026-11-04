<template>
  <li
    class="border-default flex items-center gap-2 rounded-lg border p-2"
    :class="{ 'opacity-60': added }"
  >
    <div class="min-w-0 flex-1">
      <p class="truncate text-sm font-medium" :title="product.description">
        {{ product.description }}
      </p>
      <p class="text-muted truncate text-xs">{{ product.format }}</p>
    </div>

    <BudgetCatalogPricesPopover :prices="product.prices" :stock="product.stock" />

    <UButton
      v-if="added"
      icon="i-lucide-check"
      color="neutral"
      variant="ghost"
      size="sm"
      disabled
      :aria-label="t('budgets.catalog.added')"
    />
    <UButton
      v-else
      icon="i-lucide-plus"
      size="sm"
      :aria-label="t('budgets.catalog.add')"
      @click="emit('add', product)"
    />
  </li>
</template>

<script setup lang="ts">
import type { BudgetCatalogProduct } from '../../domain'

defineProps<{
  product: BudgetCatalogProduct
  added: boolean
}>()

const emit = defineEmits<{
  (e: 'add', product: BudgetCatalogProduct): void
}>()

const { t } = useI18n()
</script>
