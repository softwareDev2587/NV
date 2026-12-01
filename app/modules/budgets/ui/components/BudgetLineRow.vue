<template>
  <tr class="border-default border-b last:border-b-0" :class="{ 'bg-error/10': hasError }">
    <td class="px-2 py-2">
      <p class="font-medium">{{ line.description }}</p>
      <p class="text-muted mt-0.5 text-xs whitespace-nowrap">
        {{ t('budgets.lines.referenceInline', { reference: line.reference }) }}
      </p>
      <p v-if="belowMinimum" class="text-error mt-1 flex items-center gap-1 text-xs">
        <UIcon name="i-lucide-triangle-alert" class="size-3.5" />
        {{ t('budgets.lines.belowMinimum') }}
      </p>
      <p v-else-if="rejectedMessage" class="text-error mt-1 flex items-center gap-1 text-xs">
        <UIcon name="i-lucide-triangle-alert" class="size-3.5" />
        {{ rejectedMessage }}
      </p>
    </td>

    <td class="px-2 py-2">
      <USelect
        v-if="line.saleModes.length > 1"
        :model-value="line.saleMode"
        :items="saleModeOptions"
        value-key="value"
        size="xs"
        class="w-16"
        :disabled="readonly"
        :aria-label="t('budgets.lines.columns.saleMode')"
        @update:model-value="onSaleModeChange"
      />
      <span v-else class="text-muted text-xs font-medium">{{ line.saleMode }}</span>
    </td>

    <td class="px-2 py-2">
      <BudgetNumberInput
        :disabled="readonly"
        :model-value="line.quantity"
        :min="1"
        :max="100000"
        :step="1"
        size="xs"
        class="w-16"
        :aria-label="quantityLabel"
        @update:model-value="emit('update', { quantity: $event })"
      />
      <p class="text-muted mt-0.5 text-[0.65rem]">{{ quantityLabel }}</p>
      <p v-if="line.saleMode === 'K'" class="text-muted text-[0.65rem]">
        {{ t('budgets.lines.kilosHint', { kilos: formatNumber(quantities.kilos, 3) }) }}
      </p>
    </td>

    <td class="px-2 py-2 text-right whitespace-nowrap">
      <span class="text-muted">{{ formatNumber(quantities.boxes, 2) }}</span>
    </td>

    <td class="px-2 py-2 text-right whitespace-nowrap">
      <span class="text-muted">{{ formatNumberUpTo(quantities.units, 3) }}</span>
    </td>

    <td class="px-2 py-2 text-right whitespace-nowrap">
      <span class="text-muted">{{ formatNumber(quantities.kilos, 3) }}</span>
    </td>

    <td class="px-2 py-2">
      <div class="flex items-center gap-1.5 whitespace-nowrap">
        <UBadge :color="priceTag.color" variant="subtle" size="sm" class="uppercase">
          {{ priceTag.label }}
        </UBadge>
        <BudgetNumberInput
          :disabled="readonly"
          :model-value="line.price"
          size="xs"
          class="w-20"
          :color="hasError ? 'error' : 'primary'"
          :highlight="hasError"
          :aria-label="t('budgets.lines.columns.price')"
          @update:model-value="emit('update', { price: $event })"
        />
        <span class="text-muted text-[0.65rem]">{{ priceUnitLabel }}</span>
        <BudgetLinePricesPopover
          :prices="line.prices"
          :price="line.price"
          @apply="emit('apply-price', $event)"
        />
      </div>

      <div v-if="hasPromotionControl" class="mt-1 flex items-center gap-1.5 whitespace-nowrap">
        <UTooltip v-if="line.specialPrice !== null" :text="specialPriceDetail">
          <UBadge color="warning" variant="subtle" size="sm">
            {{ t('budgets.lines.specialPrice') }}
          </UBadge>
        </UTooltip>
        <UTooltip v-else-if="fixedPromotion" :text="fixedPromotionLabel">
          <UBadge color="success" variant="subtle" size="sm" class="max-w-48">
            <span class="truncate">{{ fixedPromotionLabel }}</span>
          </UBadge>
        </UTooltip>
        <USelect
          v-else
          :model-value="line.promotionId ?? NO_PROMOTION"
          :items="promotionOptions"
          value-key="value"
          size="xs"
          class="w-56"
          :disabled="readonly"
          :aria-label="t('budgets.lines.promotionLabel')"
          @update:model-value="onPromotionChange"
        />
      </div>
    </td>

    <td class="px-2 py-2 text-right whitespace-nowrap">
      <span class="text-muted text-xs">{{ line.vatRate }}%</span>
    </td>

    <td class="px-2 py-2">
      <BudgetNumberInput
        :disabled="readonly"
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
        :disabled="readonly"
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
        :disabled="readonly"
        :aria-label="t('budgets.lines.remove')"
        @click="emit('remove')"
      />
    </td>
  </tr>
</template>

<script setup lang="ts">
import {
  calculateLineQuantities,
  canChoosePromotion,
  calculateLineSubtotal,
  type BudgetLine,
  type BudgetLinePatch
} from '../../domain'
import { formatCurrency } from '~/modules/shared/utils/currency'
import { formatNumber, formatNumberUpTo } from '~/modules/shared/utils/number'

const props = defineProps<{
  line: BudgetLine
  belowMinimum: boolean
  readonly?: boolean
  // errorCode con el que el servidor rechazó la línea al guardar
  rejectedCode?: string | null
}>()

const emit = defineEmits<{
  (e: 'update', patch: BudgetLinePatch): void
  (e: 'apply-price', price: number): void
  (e: 'remove'): void
}>()

const { t } = useI18n()

// Sin promoción elegida: USelect no admite null ni '' como valor de un ítem
const NO_PROMOTION = 'none'

const REJECTED_MESSAGES: Record<string, string> = {
  BUDGET_PRODUCT_NOT_QUOTABLE: 'budgets.lines.notQuotable',
  BUDGET_BELOW_MINIMUM_PRICE: 'budgets.lines.belowMinimum',
  BUDGET_SALE_MODE_NOT_ALLOWED: 'budgets.lines.saleModeNotAllowed',
  BUDGET_PROMOTION_NOT_APPLICABLE: 'budgets.lines.promotionNotApplicable',
  BUDGET_PROMOTION_NOT_DEFAULT: 'budgets.lines.promotionNotDefault'
}

const PRICE_TAGS = {
  rate: { color: 'neutral', key: 'budgets.lines.rateTag' },
  promotion: { color: 'success', key: 'budgets.lines.promotionTag' },
  special: { color: 'warning', key: 'budgets.lines.specialTag' },
  free: { color: 'info', key: 'budgets.lines.freeTag' }
} as const

const subtotal = computed(() => calculateLineSubtotal(props.line))
const quantities = computed(() => calculateLineQuantities(props.line))
const hasError = computed(() => props.belowMinimum || !!props.rejectedCode)
const rejectedMessage = computed(() => {
  const key = props.rejectedCode ? REJECTED_MESSAGES[props.rejectedCode] : null
  return key ? t(key) : ''
})
const quantityLabel = computed(() => t(`budgets.lines.quantityLabels.${props.line.saleMode}`))
const priceUnitLabel = computed(() => t(`budgets.lines.priceUnits.${props.line.priceUnit}`))
const priceTag = computed(() => {
  const tag = PRICE_TAGS[props.line.priceSource]
  return { color: tag.color, label: t(tag.key) }
})
// Promoción fija del cliente (predeterminada), que no se puede cambiar
const fixedPromotion = computed(() =>
  props.line.promotions.find((promotion) => promotion.id === props.line.defaultPromotionId)
)
const fixedPromotionLabel = computed(() =>
  fixedPromotion.value
    ? t('budgets.lines.promotionFixed', { name: fixedPromotion.value.description })
    : ''
)
const hasPromotionControl = computed(
  () => props.line.specialPrice !== null || !!fixedPromotion.value || canChoosePromotion(props.line)
)
// De dónde sale el precio especial: «Tarifa 9,95 € − 0,55 € = 9,40 €» o «Precio pactado 7,95 €».
const specialPriceDetail = computed(() => {
  const special = props.line.specialPrice
  if (!special) return ''
  const parts = [
    special.price === null
      ? t('budgets.lines.specialPriceOnRate', { price: formatCurrency(props.line.prices.rate) })
      : t('budgets.lines.specialPriceAgreed', { price: formatCurrency(special.price) })
  ]
  if (special.discountPercent > 0) {
    parts.push(
      t('budgets.lines.specialPriceDiscount', {
        discount: `${formatNumberUpTo(special.discountPercent, 2)} %`
      })
    )
  }
  if (special.discountAmount > 0) {
    parts.push(
      t('budgets.lines.specialPriceDiscount', { discount: formatCurrency(special.discountAmount) })
    )
  }
  if (parts.length > 1) {
    parts.push(t('budgets.lines.specialPriceResult', { price: formatCurrency(special.finalPrice) }))
  }
  return parts.join(' ')
})
const promotionOptions = computed(() => [
  { label: t('budgets.lines.promotionNone'), value: NO_PROMOTION },
  ...props.line.promotions.map((promotion) => ({
    label: promotion.description,
    value: promotion.id
  }))
])
const saleModeOptions = computed(() =>
  props.line.saleModes.map((mode) => ({ label: mode, value: mode }))
)

const onPromotionChange = (value: string | number) => {
  emit('update', { promotionId: value === NO_PROMOTION ? null : String(value) })
}

const onSaleModeChange = (value: string | number) => {
  if (value === 'K' || value === 'C' || value === 'U') {
    emit('update', { saleMode: value })
  }
}
</script>
