<template>
  <div>
    <h1 class="text-3xl leading-tight font-bold uppercase">{{ $t('claims.step3.title') }}</h1>
    <p class="text-muted mt-3">{{ $t('claims.step3.subtitle') }}</p>

    <div class="mt-8 flex flex-col gap-4">
      <ClaimIncidentForm
        v-for="product in products"
        :key="product.id"
        :product="product"
        :draft="drafts[product.id]!"
        :reasons="reasons"
        :reasons-loading="reasonsLoading"
        :errors="fieldErrors[product.id]"
        @update:reason="emit('update:reason', product.id, $event)"
        @update:affected-units="emit('update:affected-units', product.id, $event)"
        @update:description="emit('update:description', product.id, $event)"
        @add-photos="emit('add-photos', product.id, $event)"
        @remove-photo="emit('remove-photo', product.id, $event)"
      />
    </div>

    <UButton
      size="lg"
      block
      class="mt-10"
      :disabled="!canSubmit"
      :loading="loading"
      @click="emit('submit')"
    >
      {{ $t('claims.step3.submitCta') }}
    </UButton>
  </div>
</template>

<script setup lang="ts">
import type { ClaimFieldErrors, ClaimProduct, ClaimReason } from '../../domain'
import type { IncidentDraft } from '../composables/useClaimFlow'

defineProps<{
  products: ClaimProduct[]
  drafts: Record<string, IncidentDraft>
  fieldErrors: ClaimFieldErrors
  reasons: ClaimReason[]
  reasonsLoading: boolean
  canSubmit: boolean
  loading: boolean
}>()

const emit = defineEmits<{
  'update:reason': [productId: string, incidentReasonId: string]
  'update:affected-units': [productId: string, affectedUnits: number | null]
  'update:description': [productId: string, description: string]
  'add-photos': [productId: string, files: File[]]
  'remove-photo': [productId: string, index: number]
  submit: []
}>()
</script>
