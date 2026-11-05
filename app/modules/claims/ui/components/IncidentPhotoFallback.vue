<template>
  <div
    class="bg-elevated ring-default flex flex-col items-center justify-center gap-2 rounded-xl p-6 text-center ring"
  >
    <UIcon name="i-lucide-image-off" class="text-muted size-8" />
    <p class="text-muted text-sm">{{ t('claims.incidents.detail.info.photoUnavailable') }}</p>
    <a
      :href="photo.url"
      target="_blank"
      rel="noopener"
      :download="photo.filename"
      class="text-primary inline-flex items-center gap-1 text-sm font-medium hover:underline"
    >
      <UIcon name="i-lucide-download" class="size-4" />
      {{ t('claims.incidents.detail.info.downloadPhoto') }}
    </a>
  </div>
</template>

<script setup lang="ts">
import type { IncidentPhoto } from '../../domain'

defineProps<{
  photo: IncidentPhoto
}>()

const { t } = useI18n()
</script>
