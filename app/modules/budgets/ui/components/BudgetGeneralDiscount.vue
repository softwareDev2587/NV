<template>
  <div class="flex flex-col gap-2">
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <UFormField :label="t('budgets.generalDiscount.percent')">
        <BudgetNumberInput
          :model-value="generalDiscount.percent"
          :max="100"
          class="w-full"
          :color="hasError ? 'error' : 'primary'"
          :highlight="hasError"
          :disabled="readonly"
          @update:model-value="emit('update', { percent: $event })"
        />
      </UFormField>

      <UFormField :label="t('budgets.generalDiscount.amount')">
        <BudgetNumberInput
          :model-value="generalDiscount.amount"
          class="w-full"
          :color="hasError ? 'error' : 'primary'"
          :highlight="hasError"
          :disabled="readonly"
          @update:model-value="emit('update', { amount: $event })"
        />
      </UFormField>
    </div>

    <p v-if="hasError" class="text-error flex items-center gap-1 text-xs">
      <UIcon name="i-lucide-triangle-alert" class="size-3.5" />
      {{ t('budgets.generalDiscount.belowMinimum', { count: belowMinimumCount }) }}
    </p>
  </div>
</template>

<script setup lang="ts">
import type { BudgetGeneralDiscount } from '../../domain'

const props = defineProps<{
  generalDiscount: BudgetGeneralDiscount
  belowMinimumCount: number
  readonly?: boolean
}>()

const emit = defineEmits<{
  (e: 'update', patch: Partial<BudgetGeneralDiscount>): void
}>()

const { t } = useI18n()

const hasError = computed(
  () =>
    props.belowMinimumCount > 0 &&
    (props.generalDiscount.percent > 0 || props.generalDiscount.amount > 0)
)
</script>
