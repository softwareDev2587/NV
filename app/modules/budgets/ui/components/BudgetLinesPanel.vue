<template>
  <UCard :ui="{ root: 'h-full min-w-0', body: 'flex flex-col gap-4' }">
    <h2 class="font-semibold">{{ t('budgets.lines.title') }}</h2>

    <div
      v-if="!lines.length"
      class="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center"
    >
      <UIcon name="i-lucide-shopping-basket" class="text-muted size-8" />
      <p class="text-sm font-medium text-highlighted">{{ t('budgets.lines.empty') }}</p>
      <p class="text-muted max-w-sm text-sm">{{ t('budgets.lines.emptyHint') }}</p>
    </div>

    <template v-else>
      <BudgetLinesTable
        :lines="lines"
        :below-minimum-ids="summary.belowMinimumIds"
        :readonly="readonly"
        :rejected-lines="rejectedLines"
        @update-line="(productId, patch) => emit('update-line', productId, patch)"
        @apply-price="(productId, price) => emit('apply-price', productId, price)"
        @remove="emit('remove', $event)"
      />

      <BudgetGeneralDiscount
        :general-discount="generalDiscount"
        :below-minimum-count="belowMinimumCount"
        :readonly="readonly"
        @update="emit('update-general-discount', $event)"
      />

      <BudgetSummary :summary="summary" :has-errors="hasErrors" />

      <BudgetErrorsAlert v-if="hasErrors" :below-minimum-count="belowMinimumCount" />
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
  hasErrors: boolean
  readonly?: boolean
  rejectedLines: Record<string, string>
}>()

const emit = defineEmits<{
  (e: 'update-line', productId: string, patch: BudgetLinePatch): void
  (e: 'apply-price', productId: string, price: number): void
  (e: 'remove', productId: string): void
  (e: 'update-general-discount', patch: Partial<BudgetGeneralDiscount>): void
}>()

const { t } = useI18n()
</script>
