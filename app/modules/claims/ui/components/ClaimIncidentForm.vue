<template>
  <div class="rounded-xl border-2 border-default bg-cosec-50 p-2 dark:bg-cosec-800/40">
    <h2 class="text-lg font-semibold">{{ product.name }}</h2>
    <p class="text-muted text-sm">
      {{ $t('claims.step3.productReference', { reference: product.reference }) }}
    </p>

    <UFormField :label="$t('claims.step3.reasonLabel')" class="mt-4">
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

    <UFormField :label="$t('claims.step3.descriptionLabel')" class="mt-4">
      <UTextarea
        :model-value="draft.description"
        class="w-full"
        :rows="5"
        :placeholder="$t('claims.step3.descriptionPlaceholder')"
        @update:model-value="emit('update:description', $event)"
      />
    </UFormField>

    <template v-if="showPhotos">
      <input
        ref="fileInput"
        type="file"
        accept="image/*"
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

        <div v-if="previews.length" class="flex flex-wrap justify-center gap-3">
          <div v-for="(preview, index) in previews" :key="preview.key" class="relative">
            <img :src="preview.url" :alt="preview.name" class="size-16 rounded-lg object-cover" />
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
import { claimReasonRequiresPhotos, type ClaimProduct, type ClaimReason } from '../../domain'
import type { IncidentDraft } from '../composables/useClaimFlow'

const props = defineProps<{
  product: ClaimProduct
  draft: IncidentDraft
  reasons: ClaimReason[]
  reasonsLoading: boolean
}>()

const emit = defineEmits<{
  'update:reason': [incidentReasonId: string]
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

const onReasonChange = (value: unknown) => {
  emit('update:reason', typeof value === 'string' ? value : '')
}

type Preview = {
  key: number
  url: string
  name: string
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
      name: photo.name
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
