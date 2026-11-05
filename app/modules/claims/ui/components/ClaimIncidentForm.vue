<template>
  <div class="rounded-xl border-2 border-default bg-cosec-50 p-2 dark:bg-cosec-800/40">
    <h2 class="text-lg font-semibold">{{ product.name }}</h2>
    <p class="text-muted text-sm">
      {{ $t('claims.step3.productReference', { reference: product.reference }) }}
    </p>

    <p v-if="errors?.product" class="text-error mt-3 text-sm">
      {{ $t('claims.step3.fieldErrors.product') }}
    </p>

    <UFormField
      :label="$t('claims.step3.reasonLabel')"
      class="mt-4"
      :error="errors?.incidentReasonId && $t('claims.step3.fieldErrors.incidentReasonId')"
    >
      <USelect
        :model-value="draft.incidentReasonId"
        :items="reasonItems"
        value-key="value"
        :placeholder="$t('claims.step3.reasonPlaceholder')"
        :loading="reasonsLoading"
        :disabled="reasonsLoading"
        class="w-full"
        @update:model-value="onReasonChange"
      />
    </UFormField>

    <UFormField
      :label="$t('claims.step3.affectedUnitsLabel')"
      class="mt-4"
      :help="$t('claims.step3.affectedUnitsHelp', { units: formatNumber(product.units) })"
      :error="affectedUnitsError"
    >
      <UInput
        :model-value="draft.affectedUnits ?? undefined"
        type="number"
        step="any"
        min="0"
        inputmode="decimal"
        class="w-full"
        @update:model-value="onAffectedUnitsChange"
      />
    </UFormField>

    <UFormField
      :label="$t('claims.step3.descriptionLabel')"
      class="mt-4"
      :error="errors?.description && $t('claims.step3.fieldErrors.description')"
    >
      <UTextarea
        :model-value="draft.description"
        class="w-full"
        :rows="5"
        :maxlength="CLAIM_LIMITS.maxDescriptionLength"
        :placeholder="$t('claims.step3.descriptionPlaceholder')"
        @update:model-value="emit('update:description', $event)"
      />
      <template #hint>
        {{
          $t('claims.step3.descriptionCounter', {
            count: draft.description.length,
            max: CLAIM_LIMITS.maxDescriptionLength
          })
        }}
      </template>
    </UFormField>

    <template v-if="showPhotos">
      <input
        ref="fileInput"
        type="file"
        :accept="CLAIM_LIMITS.acceptAttribute"
        multiple
        class="hidden"
        @change="onFileChange"
      />

      <div class="mt-4 flex flex-col items-center gap-4">
        <UButton
          variant="ghost"
          color="neutral"
          icon="i-lucide-camera"
          class="border-2 border-dashed border-gray-300 dark:border-cosec-700"
          @click="fileInput?.click()"
        >
          {{ $t('claims.step3.attachPhotoCta') }}
        </UButton>

        <p v-if="errors?.photos" class="text-error text-sm">
          {{ $t('claims.step3.fieldErrors.photos') }}
        </p>

        <div v-if="previews.length" class="flex flex-wrap justify-center gap-3">
          <div v-for="(preview, index) in previews" :key="preview.key" class="relative">
            <div
              v-if="preview.failed"
              class="border-default bg-default flex size-16 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-lg border p-1"
            >
              <UIcon name="i-lucide-image" class="text-muted size-5 shrink-0" />
              <span class="text-muted w-full truncate text-center text-[10px]">
                {{ preview.name }}
              </span>
            </div>
            <img
              v-else
              :src="preview.url"
              :alt="preview.name"
              class="size-16 rounded-lg object-cover"
              @error="preview.failed = true"
            />
            <UButton
              icon="i-lucide-x"
              color="neutral"
              size="xs"
              square
              :aria-label="$t('claims.step3.removePhotoCta')"
              class="absolute -top-1 -right-1 rounded-full"
              @click="emit('remove-photo', index)"
            />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { SelectItem } from '@nuxt/ui'
import {
  CLAIM_LIMITS,
  claimReasonRequiresPhotos,
  isAffectedUnitsValid,
  type ClaimFieldErrors,
  type ClaimProduct,
  type ClaimReason
} from '../../domain'
import { formatNumber } from '~/modules/shared/utils/number'
import type { IncidentDraft } from '../composables/useClaimFlow'

const props = defineProps<{
  product: ClaimProduct
  draft: IncidentDraft
  reasons: ClaimReason[]
  reasonsLoading: boolean
  errors?: ClaimFieldErrors[string]
}>()

const emit = defineEmits<{
  'update:reason': [incidentReasonId: string]
  'update:affected-units': [affectedUnits: number | null]
  'update:description': [description: string]
  'add-photos': [files: File[]]
  'remove-photo': [index: number]
}>()

const { t, te } = useI18n()

const reasonItems = computed<SelectItem[]>(() =>
  props.reasons.map((reason) => {
    const labelKey = `claims.reasons.${reason.incidentReason}`

    return {
      label: te(labelKey) ? t(labelKey) : reason.incidentReason,
      value: reason.id
    }
  })
)

const selectedReason = computed(() =>
  props.reasons.find((reason) => reason.id === props.draft.incidentReasonId)
)

const showPhotos = computed(
  () => !!selectedReason.value && claimReasonRequiresPhotos(selectedReason.value.incidentReason)
)

const affectedUnitsError = computed(() => {
  const { affectedUnits } = props.draft
  const units = formatNumber(props.product.units)

  if (affectedUnits !== null && !isAffectedUnitsValid(affectedUnits, props.product.units)) {
    return t('claims.step3.affectedUnitsError', { units })
  }

  return props.errors?.affectedUnits
    ? t('claims.step3.fieldErrors.affectedUnits', { units })
    : undefined
})

const onAffectedUnitsChange = (value: unknown) => {
  const parsed = value === '' || value === null || value === undefined ? null : Number(value)

  emit('update:affected-units', parsed !== null && Number.isFinite(parsed) ? parsed : null)
}

const onReasonChange = (value: unknown) => {
  emit('update:reason', typeof value === 'string' ? value : '')
}

type Preview = {
  key: number
  url: string
  name: string
  failed: boolean
}

const fileInput = ref<HTMLInputElement | null>(null)
const previews = ref<Preview[]>([])
let previewKey = 0

watch(
  () => props.draft.photos,
  (photos) => {
    previews.value.forEach((preview) => URL.revokeObjectURL(preview.url))
    previews.value = photos.map((photo) => ({
      key: previewKey++,
      url: URL.createObjectURL(photo),
      name: photo.name,
      failed: false
    }))
  },
  { immediate: true, deep: true }
)

onScopeDispose(() => {
  previews.value.forEach((preview) => URL.revokeObjectURL(preview.url))
})

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])

  emit('add-photos', files)
  input.value = ''
}
</script>
