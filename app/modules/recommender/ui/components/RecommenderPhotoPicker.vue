<template>
  <section class="flex flex-col gap-4">
    <div class="flex items-center justify-between gap-2">
      <h2 class="font-semibold">{{ t('recommender.photos.title') }}</h2>
      <span class="text-muted text-sm" :class="{ 'text-primary font-medium': full }">
        {{ t('recommender.photos.counter', { n: photos.length, max }) }}
      </span>
    </div>

    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <UButton
        block
        size="xl"
        icon="i-lucide-camera"
        :label="t('recommender.photos.takePhoto')"
        :disabled="!canAdd"
        :loading="processing"
        @click="cameraInput?.click()"
      />
      <UButton
        block
        size="xl"
        color="neutral"
        variant="outline"
        icon="i-lucide-image"
        :label="t('recommender.photos.chooseGallery')"
        :disabled="!canAdd"
        @click="galleryInput?.click()"
      />
    </div>

    <input
      ref="cameraInput"
      type="file"
      accept="image/*"
      capture="environment"
      class="hidden"
      @change="onChange"
    />
    <input
      ref="galleryInput"
      type="file"
      accept="image/*"
      multiple
      class="hidden"
      @change="onChange"
    />

    <p v-if="!photos.length" class="text-muted text-sm">{{ t('recommender.photos.hint') }}</p>

    <ul v-else class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
      <li
        v-for="(photo, index) in photos"
        :key="photo.id"
        class="border-default relative aspect-square overflow-hidden rounded-md border"
      >
        <img
          :src="photo.previewUrl"
          :alt="t('recommender.photos.alt', { n: index + 1 })"
          class="size-full object-cover"
        />
        <UButton
          icon="i-lucide-x"
          size="xs"
          color="neutral"
          variant="solid"
          class="absolute top-1 right-1 rounded-full"
          :aria-label="t('recommender.photos.remove', { n: index + 1 })"
          :disabled="!canEdit"
          @click="emit('remove', photo.id)"
        />
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import type { RecommenderPhoto } from '../composables/useMenuRecommender'

interface Props {
  photos: RecommenderPhoto[]
  max: number
  canAdd: boolean
  canEdit: boolean
  processing: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  add: [files: File[]]
  remove: [id: string]
}>()

const { t } = useI18n()

const cameraInput = ref<HTMLInputElement | null>(null)
const galleryInput = ref<HTMLInputElement | null>(null)
const full = computed(() => props.photos.length >= props.max)

const onChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  emit('add', Array.from(input.files ?? []))
  // Permite volver a elegir la misma foto.
  input.value = ''
}
</script>
