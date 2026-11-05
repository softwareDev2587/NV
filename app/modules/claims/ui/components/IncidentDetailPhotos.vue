<template>
  <section>
    <h3 class="flex items-center gap-2 font-semibold">
      <UIcon name="i-lucide-image" class="text-primary size-5" />
      {{ t('claims.incidents.detail.info.photos', { count: photos.length }) }}
    </h3>

    <ul class="mt-3 space-y-3">
      <li v-for="(photo, index) in photos" :key="photo.id" class="flex items-center gap-3">
        <IncidentPhotoFallback
          v-if="failedPhotoIds.has(photo.id)"
          :photo="photo"
          compact
          class="size-24 shrink-0"
        />
        <button
          v-else
          type="button"
          class="focus-visible:ring-primary group relative size-24 shrink-0 overflow-hidden rounded-xl focus-visible:ring-2 focus-visible:outline-none"
          :aria-label="t('claims.incidents.detail.info.expandPhoto')"
          @click="openPhoto(index)"
        >
          <img
            :src="photo.url"
            :alt="photo.filename"
            loading="lazy"
            class="size-full object-cover transition-transform group-hover:scale-105"
            @error="failedPhotoIds.add(photo.id)"
          />
          <span
            class="bg-default/90 ring-default absolute right-1 bottom-1 flex size-6 items-center justify-center rounded-md ring"
          >
            <UIcon name="i-lucide-maximize-2" class="size-3.5" />
          </span>
        </button>

        <div class="min-w-0 text-sm">
          <p class="truncate">{{ photo.filename }}</p>
          <p class="text-muted">{{ formatFileSize(photo.sizeBytes) }}</p>
        </div>
      </li>
    </ul>

    <IncidentPhotosModal
      v-model:open="photosModalOpen"
      :photos="photos"
      :start-index="selectedPhotoIndex"
    />
  </section>
</template>

<script setup lang="ts">
import type { IncidentPhoto } from '../../domain'
import { formatFileSize } from '~/modules/shared/utils/fileSize'

defineProps<{
  photos: IncidentPhoto[]
}>()

const { t } = useI18n()

const photosModalOpen = ref(false)
const selectedPhotoIndex = ref(0)
const failedPhotoIds = reactive(new Set<string>())

const openPhoto = (index: number) => {
  selectedPhotoIndex.value = index
  photosModalOpen.value = true
}
</script>
