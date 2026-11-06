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
  </section>
</template>

<script setup lang="ts">
import type { IncidentDetail } from '../../domain'

const { incident } = defineProps<{
  incident: IncidentDetail
}>()

const { t } = useI18n()

const paragraphs = computed(() =>
  incident.description
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
)
</script>
