<template>
  <section>
    <h2 class="flex items-center gap-2 font-semibold">
      <UIcon name="i-lucide-file-text" class="text-primary size-5" />
      {{ t('claims.incidents.detail.info.title') }}
    </h2>

    <div class="mt-3">
      <p class="text-muted text-xs font-medium tracking-wide uppercase">
        {{ t('claims.incidents.detail.info.reason') }}
      </p>
      <div class="bg-elevated mt-2 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
        <UIcon name="i-lucide-tag" class="text-muted size-4" />
        {{ t(`claims.reasons.${incident.incidentReason}`) }}
      </div>

      <p class="text-muted mt-4 text-xs font-medium tracking-wide uppercase">
        {{ t('claims.incidents.detail.info.description') }}
      </p>
      <div class="mt-2 space-y-3">
        <p v-for="(paragraph, index) in paragraphs" :key="index" class="whitespace-pre-line">
          {{ paragraph }}
        </p>
      </div>
    </div>

    <template v-if="incident.photos.length">
      <USeparator class="my-6" />

      <h3 class="flex items-center gap-2 font-semibold">
        <UIcon name="i-lucide-image" class="text-primary size-5" />
        {{ t('claims.incidents.detail.info.photos', { count: incident.photos.length }) }}
      </h3>

      <div class="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div v-for="(photo, index) in incident.photos" :key="photo.id">
          <IncidentPhotoFallback
            v-if="failedPhotoIds.has(photo.id)"
            :photo="photo"
            class="aspect-video w-full"
          />
          <button
            v-else
            type="button"
            class="focus-visible:ring-primary group relative block w-full overflow-hidden rounded-xl focus-visible:ring-2 focus-visible:outline-none"
            :aria-label="t('claims.incidents.detail.info.expandPhoto')"
            @click="openPhoto(index)"
          >
            <img
              :src="photo.url"
              :alt="photo.filename"
              loading="lazy"
              class="aspect-video w-full object-cover transition-transform group-hover:scale-105"
              @error="failedPhotoIds.add(photo.id)"
            />
            <span
              class="bg-default/90 ring-default absolute right-2 bottom-2 flex size-8 items-center justify-center rounded-lg ring"
            >
              <UIcon name="i-lucide-maximize-2" class="size-4" />
            </span>
          </button>

          <div class="mt-1.5 flex items-center justify-between gap-2 text-sm">
            <span class="truncate">{{ photo.filename }}</span>
            <span class="text-muted shrink-0">{{ formatFileSize(photo.sizeBytes) }}</span>
          </div>
        </div>
      </div>
    </template>

    <IncidentPhotosModal
      v-model:open="photosModalOpen"
      :photos="incident.photos"
      :start-index="selectedPhotoIndex"
    />
  </section>
</template>

<script setup lang="ts">
import type { IncidentDetail } from '../../domain'
import { formatFileSize } from '~/modules/shared/utils/fileSize'

const { incident } = defineProps<{
  incident: IncidentDetail
}>()

const { t } = useI18n()

const photosModalOpen = ref(false)
const selectedPhotoIndex = ref(0)
const failedPhotoIds = reactive(new Set<string>())

const paragraphs = computed(() =>
  incident.description
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
)

const openPhoto = (index: number) => {
  selectedPhotoIndex.value = index
  photosModalOpen.value = true
}
</script>
