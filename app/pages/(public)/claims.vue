<template>
  <section class="flex flex-col gap-6">
    <UButton
      v-if="step === 2 || step === 3"
      variant="link"
      color="neutral"
      icon="i-lucide-chevron-left"
      class="-ml-1 self-start"
      @click="goToStep(step === 3 ? 2 : 1)"
    >
      {{ $t('claims.common.back') }}
    </UButton>

    <ClaimStepper v-if="step <= 3" :current="step" />

    <ClaimStepDeliveryNote
      v-if="step === 1"
      v-model:series="deliveryNoteSeries"
      v-model:number="deliveryNoteNumber"
      :loading="loading"
      :has-error="hasError"
      :can-continue="canContinueStep1"
      @submit="verifyDeliveryNote"
    />

    <ClaimStepProducts
      v-else-if="step === 2"
      :products="products"
      :selected-ids="selectedProductIds"
      :delivery-note-series="deliveryNote?.series ?? ''"
      :delivery-note-number="deliveryNote?.number ?? ''"
      :can-continue="canContinueStep2"
      @toggle="toggleProduct"
      @continue="goToStep(3)"
    />

    <ClaimStepIncidents
      v-else-if="step === 3"
      :products="selectedProducts"
      :drafts="incidentDrafts"
      :field-errors="fieldErrors"
      :reasons="claimReasons"
      :reasons-loading="reasonsLoading"
      :can-submit="canSubmit"
      :loading="loading"
      @update:reason="updateReason"
      @update:affected-units="updateAffectedUnits"
      @update:description="updateDescription"
      @add-photos="addPhotos"
      @remove-photo="removePhoto"
      @submit="submitClaim"
    />

    <ClaimStepSuccess v-else-if="step === 4" :tracking-number="trackingNumber" @reset="reset" />
  </section>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'claim'
})

useSeoMeta({
  robots: 'noindex'
})

const {
  step,
  deliveryNoteSeries,
  deliveryNoteNumber,
  deliveryNote,
  products,
  claimReasons,
  selectedProductIds,
  selectedProducts,
  incidentDrafts,
  fieldErrors,
  trackingNumber,
  loading,
  reasonsLoading,
  hasError,
  canContinueStep1,
  canContinueStep2,
  canSubmit,
  verifyDeliveryNote,
  toggleProduct,
  updateReason,
  updateAffectedUnits,
  updateDescription,
  addPhotos,
  removePhoto,
  goToStep,
  submitClaim,
  reset
} = useClaimFlow()
</script>
