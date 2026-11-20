<template>
  <li
    class="border-default flex items-center gap-2 rounded-lg border p-2"
    :class="{ 'opacity-60': added }"
  >
    <div class="min-w-0 flex-1">
      <p class="line-clamp-2 text-sm font-medium" :title="product.description">
        {{ product.description }}
      </p>
      <p class="mt-1 flex min-w-0 flex-wrap items-center gap-1.5">
        <UBadge color="neutral" variant="subtle" size="sm" class="whitespace-nowrap">
          {{ t('budgets.catalog.referenceInline', { reference: product.reference }) }}
        </UBadge>
        <UBadge v-if="product.isNew" color="success" variant="subtle" size="sm">
          {{ t('budgets.catalog.newBadge') }}
        </UBadge>
        <span v-if="product.format" class="text-muted truncate text-xs">
          / {{ product.format }}
        </span>
      </p>
    </div>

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
      :disabled="disabled"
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
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'add', product: BudgetCatalogProduct): void
}>()

const { t } = useI18n()
</script>
