<template>
  <!-- relative: los sr-only (absolute) de la cabecera quedan dentro del scroll de la tabla. -->
  <div class="relative overflow-x-auto">
    <table class="w-full min-w-[78rem] text-sm">
      <thead class="bg-elevated/50 text-muted text-xs whitespace-nowrap uppercase">
        <tr>
          <th class="px-2 py-2 text-left font-medium">
            {{ t('budgets.lines.columns.reference') }}
          </th>
          <th class="px-2 py-2 text-left font-medium">{{ t('budgets.lines.columns.product') }}</th>
          <th class="px-2 py-2 text-left font-medium">{{ t('budgets.lines.columns.saleMode') }}</th>
          <th class="px-2 py-2 text-left font-medium">{{ t('budgets.lines.columns.quantity') }}</th>
          <th class="px-2 py-2 text-right font-medium">{{ t('budgets.lines.columns.boxes') }}</th>
          <th class="px-2 py-2 text-right font-medium">{{ t('budgets.lines.columns.units') }}</th>
          <th class="px-2 py-2 text-right font-medium">{{ t('budgets.lines.columns.kilos') }}</th>
          <th class="px-2 py-2 text-left font-medium">{{ t('budgets.lines.columns.price') }}</th>
          <th class="px-2 py-2 text-right font-medium">{{ t('budgets.lines.columns.vat') }}</th>
          <th class="px-2 py-2 text-left font-medium">
            {{ t('budgets.lines.columns.erpDiscount') }}
          </th>
          <th class="px-2 py-2 text-left font-medium">
            {{ t('budgets.lines.columns.discountPercent') }}
          </th>
          <th class="px-2 py-2 text-left font-medium">
            {{ t('budgets.lines.columns.discountAmount') }}
          </th>
          <th class="px-2 py-2 text-right font-medium">
            {{ t('budgets.lines.columns.amount') }}
          </th>
          <th class="px-2 py-2">
            <span class="sr-only">{{ t('budgets.lines.columns.actions') }}</span>
          </th>
        </tr>
      </thead>

      <tbody>
        <BudgetLineRow
          v-for="line in lines"
          :key="line.productId"
          :line="line"
          :below-minimum="belowMinimumIds.has(line.productId)"
          :readonly="readonly"
          :rejected-code="rejectedLines[line.productId] ?? null"
          @update="emit('update-line', line.productId, $event)"
          @apply-price="emit('apply-price', line.productId, $event)"
          @remove="emit('remove', line.productId)"
        />
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import type { BudgetLine, BudgetLinePatch } from '../../domain'

defineProps<{
  lines: BudgetLine[]
  belowMinimumIds: Set<string>
  readonly?: boolean
  rejectedLines: Record<string, string>
}>()

const emit = defineEmits<{
  (e: 'update-line', productId: string, patch: BudgetLinePatch): void
  (e: 'apply-price', productId: string, price: number): void
  (e: 'remove', productId: string): void
}>()

const { t } = useI18n()
</script>
