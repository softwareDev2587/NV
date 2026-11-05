<template>
  <button
    type="button"
    class="flex w-full items-center justify-between gap-4 rounded-xl border-2 p-4 text-left transition-colors"
    :class="
      selected
        ? 'border-copri-700 bg-copri-50 dark:border-copri-300 dark:bg-copri-950/40'
        : 'border-default bg-default hover:border-copri-300'
    "
    @click="emit('toggle')"
  >
    <span class="flex flex-col gap-1">
      <span class="font-semibold">{{ product.name }}</span>
      <span class="text-muted text-sm">
        {{
          $t('claims.step2.productReference', {
            reference: product.reference,
            units: formatNumber(product.units)
          })
        }}
      </span>
    </span>

    <UCheckbox :model-value="selected" tabindex="-1" class="pointer-events-none shrink-0" />
  </button>
</template>

<script setup lang="ts">
import type { ClaimProduct } from '../../domain'
import { formatNumber } from '~/modules/shared/utils/number'

defineProps<{
  product: ClaimProduct
  selected: boolean
}>()

const emit = defineEmits<{
  toggle: []
}>()
</script>
