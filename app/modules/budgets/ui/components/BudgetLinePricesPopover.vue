<template>
  <UPopover v-model:open="open" :content="{ side: 'bottom', align: 'end' }">
    <UButton
      icon="i-lucide-eye"
      color="neutral"
      variant="ghost"
      size="sm"
      :aria-label="t('budgets.linePrices.show')"
    />

    <template #content>
      <div class="w-64 space-y-3 p-3 text-xs">
        <p class="text-primary font-medium">{{ t('budgets.linePrices.title') }}</p>

        <div class="grid grid-cols-3 gap-2">
          <UButton
            v-for="option in priceOptions"
            :key="option.key"
            :color="isCurrent(option.value) ? 'primary' : 'neutral'"
            variant="outline"
            size="xs"
            class="flex-col gap-1"
            @click="apply(option.value)"
          >
            <span class="text-muted text-[0.7rem]">{{ option.label }}</span>
            <span class="font-semibold">{{ formatCurrency(option.value) }}</span>
          </UButton>
        </div>

        <USeparator />

        <div class="space-y-1">
          <p class="text-muted">{{ t('budgets.linePrices.mode') }}</p>
          <div class="flex items-center justify-between gap-2">
            <span class="text-success flex items-center gap-1">
              <UIcon name="i-lucide-check" class="size-3.5" />
              {{ t('budgets.linePrices.mostAccepted') }}
            </span>
            <UButton
              :color="isCurrent(prices.mode) ? 'primary' : 'neutral'"
              variant="outline"
              size="xs"
              @click="apply(prices.mode)"
            >
              {{ formatCurrency(prices.mode) }}
            </UButton>
          </div>
        </div>
      </div>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
import type { BudgetCatalogPrices } from '../../domain'
import { formatCurrency, toCents } from '~/modules/shared/utils/currency'

const props = defineProps<{
  prices: BudgetCatalogPrices
  price: number
}>()

const emit = defineEmits<{
  (e: 'apply', price: number): void
}>()

const { t } = useI18n()

const open = ref(false)

const priceOptions = computed(() => [
  { key: 'rate', label: t('budgets.linePrices.rate'), value: props.prices.rate },
  { key: 'max', label: t('budgets.linePrices.max'), value: props.prices.max },
  { key: 'min', label: t('budgets.linePrices.min'), value: props.prices.min }
])

const isCurrent = (value: number) => toCents(value) === toCents(props.price)

const apply = (value: number) => {
  emit('apply', value)
  open.value = false
}
</script>
