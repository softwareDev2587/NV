<template>
  <section>
    <h2 class="flex items-center gap-2 font-semibold">
      <UIcon name="i-lucide-package" class="text-primary size-5" />
      {{ t('claims.incidents.detail.product.title') }}
    </h2>

    <div
      class="ring-default mt-3 flex flex-col gap-4 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="flex items-center gap-4">
        <div
          class="bg-coter-100 dark:bg-coter-950 flex size-14 shrink-0 items-center justify-center rounded-lg"
        >
          <UIcon name="i-lucide-package" class="text-coter-600 dark:text-coter-300 size-6" />
        </div>
        <div class="min-w-0">
          <p class="font-semibold">{{ product.name }}</p>
          <p class="text-muted text-sm">
            {{ t('claims.incidents.detail.product.reference', { reference: product.reference }) }}
          </p>
        </div>
      </div>

      <div class="border-default sm:border-l sm:pl-6">
        <p class="text-muted text-xs font-medium tracking-wide uppercase">
          {{ t('claims.incidents.detail.product.affectedUnits') }}
        </p>
        <p class="mt-1 font-semibold">
          {{ unitsLabel }}
        </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { IncidentDetail } from '../../domain'
import { formatNumber } from '~/modules/shared/utils/number'

const { product } = defineProps<{
  product: IncidentDetail['product']
}>()

const { t } = useI18n()

// Singular solo con exactamente 1: «0,5 unidades», «2,5 unidades»
const unitsLabel = computed(() =>
  t(
    'claims.incidents.detail.product.units',
    { count: formatNumber(product.affectedUnits) },
    product.affectedUnits === 1 ? 1 : 2
  )
)
</script>
