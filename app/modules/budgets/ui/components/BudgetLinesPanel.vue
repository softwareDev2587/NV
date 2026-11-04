<template>
  <UCard :ui="{ root: 'h-full min-w-0', body: 'flex flex-col gap-4' }">
    <h2 class="font-semibold">{{ t('budgets.lines.title') }}</h2>

    <p v-if="!lines.length" class="text-muted py-10 text-center text-sm">
      {{ t('budgets.lines.empty') }}
    </p>

    <template v-else>
      <BudgetLinesTable
        :lines="lines"
        :below-minimum-ids="summary.belowMinimumIds"
        :over-stock-ids="summary.overStockIds"
        @update-line="(productId, patch) => emit('update-line', productId, patch)"
        @apply-price="(productId, price) => emit('apply-price', productId, price)"
        @remove="emit('remove', $event)"
      />

      <BudgetGeneralDiscount
        :general-discount="generalDiscount"
        :below-minimum-count="belowMinimumCount"
        @update="emit('update-general-discount', $event)"
      />

      <BudgetSummary :summary="summary" :has-errors="hasErrors" />

      <BudgetErrorsAlert
        v-if="hasErrors"
        :below-minimum-count="belowMinimumCount"
        :over-stock-count="overStockCount"
      />
    </template>
  </UCard>
</template>

<script setup lang="ts">
import type {
  BudgetGeneralDiscount,
  BudgetLine,
  BudgetLinePatch,
  BudgetSummary
} from '../../domain'

defineProps<{
  lines: BudgetLine[]
  generalDiscount: BudgetGeneralDiscount
  summary: BudgetSummary
  belowMinimumCount: number
  overStockCount: number
  hasErrors: boolean
}>()

const emit = defineEmits<{
  (e: 'update-line', productId: string, patch: BudgetLinePatch): void
  (e: 'apply-price', productId: string, price: number): void
  (e: 'remove', productId: string): void
  (e: 'update-general-discount', patch: Partial<BudgetGeneralDiscount>): void
}>()

const { t } = useI18n()
</script>
