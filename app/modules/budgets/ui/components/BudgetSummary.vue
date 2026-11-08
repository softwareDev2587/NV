<template>
  <dl class="ml-auto w-full max-w-80 space-y-1 text-sm">
    <div class="flex justify-between">
      <dt class="text-muted">{{ t('budgets.summary.linesSubtotal') }}</dt>
      <dd>{{ formatCurrency(summary.linesSubtotal) }}</dd>
    </div>
    <div v-if="summary.generalDiscount > 0" class="flex justify-between">
      <dt class="text-muted">{{ t('budgets.summary.generalDiscount') }}</dt>
      <dd>{{ formatCurrency(-summary.generalDiscount) }}</dd>
    </div>
    <div class="flex justify-between">
      <dt class="text-muted">{{ t('budgets.summary.taxableBase') }}</dt>
      <dd>{{ formatCurrency(summary.taxableBase) }}</dd>
    </div>
    <div v-for="row in summary.vatBreakdown" :key="row.vatRate" class="flex justify-between">
      <dt class="text-muted">
        {{ t('budgets.summary.vatRate', { rate: row.vatRate }) }}
        <span class="text-xs">
          ({{ t('budgets.summary.vatRateBase', { base: formatCurrency(row.taxableBase) }) }})
        </span>
      </dt>
      <dd>{{ formatCurrency(row.vat) }}</dd>
    </div>

    <USeparator class="py-1" />

    <div
      class="flex justify-between text-base font-bold"
      :class="hasErrors ? 'text-error' : 'text-primary'"
    >
      <dt>{{ t('budgets.summary.total') }}</dt>
      <dd>{{ formatCurrency(summary.total) }}</dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import type { BudgetSummary } from '../../domain'
import { formatCurrency } from '~/modules/shared/utils/currency'

defineProps<{
  summary: BudgetSummary
  hasErrors: boolean
}>()

const { t } = useI18n()
</script>
