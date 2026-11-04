<template>
  <UPopover :content="{ side: 'right', align: 'start' }">
    <UButton
      icon="i-lucide-eye"
      color="neutral"
      variant="ghost"
      size="sm"
      :aria-label="t('budgets.catalog.showPrices')"
    />

    <template #content>
      <dl class="w-52 space-y-1.5 p-3 text-xs">
        <div class="flex justify-between">
          <dt class="text-muted">{{ t('budgets.prices.rate') }}</dt>
          <dd class="font-medium">{{ formatCurrency(prices.rate) }}</dd>
        </div>
        <div class="flex justify-between">
          <dt class="text-muted">{{ t('budgets.prices.max') }}</dt>
          <dd class="font-medium">{{ formatCurrency(prices.max) }}</dd>
        </div>
        <div class="flex justify-between">
          <dt class="text-muted">{{ t('budgets.prices.min') }}</dt>
          <dd class="text-error font-medium">{{ formatCurrency(prices.min) }}</dd>
        </div>

        <USeparator class="py-1" />

        <div class="flex justify-between">
          <dt class="text-muted">{{ t('budgets.prices.mode') }}</dt>
          <dd class="text-success font-medium">{{ formatCurrency(prices.mode) }}</dd>
        </div>

        <USeparator class="py-1" />

        <div class="flex items-center justify-between">
          <dt class="text-muted">{{ t('budgets.prices.stock') }}</dt>
          <dd>
            <UBadge color="neutral" variant="outline" size="sm">{{ stock }}</UBadge>
          </dd>
        </div>
      </dl>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
import type { BudgetCatalogPrices } from '../../domain'
import { formatCurrency } from '~/modules/shared/utils/currency'

defineProps<{
  prices: BudgetCatalogPrices
  stock: number
}>()

const { t } = useI18n()
</script>
