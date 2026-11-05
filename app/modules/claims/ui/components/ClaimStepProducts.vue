<template>
  <div>
    <h1 class="text-3xl leading-tight font-bold uppercase">{{ $t('claims.step2.title') }}</h1>
    <p class="text-muted mt-3">
      {{ $t('claims.step2.subtitle', { series: deliveryNoteSeries, number: deliveryNoteNumber }) }}
    </p>

    <p v-if="products.length === 0" class="text-muted mt-8">{{ $t('claims.step2.empty') }}</p>

    <div v-else class="mt-8 flex flex-col gap-3">
      <ClaimProductCard
        v-for="product in products"
        :key="product.id"
        :product="product"
        :selected="selectedIds.includes(product.id)"
        @toggle="emit('toggle', product.id)"
      />
    </div>

    <UButton size="lg" block class="mt-8" :disabled="!canContinue" @click="emit('continue')">
      {{ $t('claims.step2.continueCta', { count: selectedIds.length }, selectedIds.length) }}
    </UButton>
  </div>
</template>

<script setup lang="ts">
import type { ClaimProduct } from '../../domain'

defineProps<{
  products: ClaimProduct[]
  selectedIds: string[]
  deliveryNoteSeries: string
  deliveryNoteNumber: string
  canContinue: boolean
}>()

const emit = defineEmits<{
  toggle: [productId: string]
  continue: []
}>()
</script>
