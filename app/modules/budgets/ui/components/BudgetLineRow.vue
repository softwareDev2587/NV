<template>
  <tr class="border-default border-b last:border-b-0" :class="{ 'bg-error/10': hasError }">
    <td class="px-2 py-2">
      <p class="font-medium">{{ line.description }}</p>
      <div class="mt-1 flex flex-wrap items-center gap-2">
        <UBadge
          :color="overStock ? 'error' : 'neutral'"
          variant="outline"
          size="sm"
          :title="t('budgets.lines.stock')"
        >
          {{ line.stock }}
        </UBadge>
      </div>
      <p v-if="belowMinimum" class="text-error mt-1 flex items-center gap-1 text-xs">
        <UIcon name="i-lucide-triangle-alert" class="size-3.5" />
        {{ t('budgets.lines.belowMinimum') }}
      </p>
      <p v-if="overStock" class="text-error mt-1 flex items-center gap-1 text-xs">
        <UIcon name="i-lucide-triangle-alert" class="size-3.5" />
        {{ t('budgets.lines.overStock', { stock: line.stock }) }}
      </p>
    </td>

    <td class="px-2 py-2">
      <BudgetNumberInput
        :model-value="line.quantity"
        :min="1"
        :step="1"
        size="xs"
        class="w-16"
        :color="overStock ? 'error' : 'primary'"
        :highlight="overStock"
        :aria-label="t('budgets.lines.columns.quantity')"
        @update:model-value="emit('update', { quantity: $event })"
      />
    </td>

    <td class="text-muted px-2 py-2 text-xs whitespace-nowrap">{{ line.packaging }}</td>

    <td class="px-2 py-2">
      <div class="flex items-center gap-1.5">
        <UBadge
          :color="line.priceSource === 'rate' ? 'neutral' : 'info'"
          variant="subtle"
          size="sm"
          class="uppercase"
        >
          {{
            line.priceSource === 'rate' ? t('budgets.lines.rateTag') : t('budgets.lines.freeTag')
          }}
        </UBadge>
        <BudgetNumberInput
          :model-value="line.price"
          size="xs"
          class="w-20"
          :color="belowMinimum ? 'error' : 'primary'"
          :highlight="belowMinimum"
          :aria-label="t('budgets.lines.columns.price')"
          @update:model-value="emit('update', { price: $event })"
        />
        <BudgetLinePricesPopover
          :prices="line.prices"
          :price="line.price"
          @apply="emit('apply-price', $event)"
        />
      </div>
    </td>

    <td class="px-2 py-2">
      <BudgetNumberInput
        :model-value="line.erpDiscountPercent"
        :max="100"
        size="xs"
        class="w-16"
        :aria-label="t('budgets.lines.columns.erpDiscount')"
        @update:model-value="emit('update', { erpDiscountPercent: $event })"
      />
    </td>

    <td class="px-2 py-2">
      <BudgetNumberInput
        :model-value="line.discountPercent"
        :max="100"
        size="xs"
        class="w-16"
        :aria-label="t('budgets.lines.columns.discountPercent')"
        @update:model-value="emit('update', { discountPercent: $event })"
      />
    </td>

    <td class="px-2 py-2">
      <BudgetNumberInput
        :model-value="line.discountAmount"
        size="xs"
        class="w-16"
        :aria-label="t('budgets.lines.columns.discountAmount')"
        @update:model-value="emit('update', { discountAmount: $event })"
      />
    </td>

    <td
      class="px-2 py-2 text-right font-medium whitespace-nowrap"
      :class="{ 'text-error': hasError }"
    >
      {{ formatCurrency(subtotal) }}
    </td>

    <td class="px-2 py-2">
      <UButton
        icon="i-lucide-trash-2"
        color="neutral"
        variant="ghost"
        size="sm"
        :aria-label="t('budgets.lines.remove')"
        @click="emit('remove')"
      />
    </td>
  </tr>
</template>

<script setup lang="ts">
import { calculateLineSubtotal, type BudgetLine, type BudgetLinePatch } from '../../domain'
import { formatCurrency } from '~/modules/shared/utils/currency'

const props = defineProps<{
  line: BudgetLine
  belowMinimum: boolean
  overStock: boolean
}>()

const emit = defineEmits<{
  (e: 'update', patch: BudgetLinePatch): void
  (e: 'apply-price', price: number): void
  (e: 'remove'): void
}>()

const { t } = useI18n()

const subtotal = computed(() => calculateLineSubtotal(props.line))
const hasError = computed(() => props.belowMinimum || props.overStock)
</script>
