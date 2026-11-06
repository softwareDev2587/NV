<template>
  <div
    class="bg-elevated ring-default flex flex-col items-center justify-center rounded-xl text-center ring"
    :class="compact ? 'gap-1 p-2' : 'gap-2 p-6'"
    :title="t('claims.incidents.detail.info.photoUnavailable')"
  >
    <UIcon name="i-lucide-image-off" class="text-muted" :class="compact ? 'size-5' : 'size-8'" />
    <p class="text-muted text-sm" :class="{ 'sr-only': compact }">
      {{ t('claims.incidents.detail.info.photoUnavailable') }}
    </p>
    <a
      :href="photo.url"
      target="_blank"
      rel="noopener"
      :download="photo.filename"
      class="text-primary inline-flex items-center gap-1 font-medium hover:underline"
      :class="compact ? 'text-xs' : 'text-sm'"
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
  compact?: boolean
}>()

const { t } = useI18n()
</script>
