<template>
  <section>
    <h2 class="flex items-center gap-2 font-semibold">
      <UIcon name="i-lucide-triangle-alert" class="text-primary size-5" />
      {{ t('claims.incidents.detail.info.title') }}
    </h2>

    <p class="mt-3 text-lg font-semibold">
      {{ t(`claims.reasons.${incident.incidentReason}`) }}
    </p>

    <h3 class="text-muted mt-4 text-sm font-medium">
      {{ t('claims.incidents.detail.info.description') }}
    </h3>
    <div v-if="paragraphs.length" class="mt-1.5 max-w-prose space-y-3">
      <p v-for="(paragraph, index) in paragraphs" :key="index" class="whitespace-pre-line">
        {{ paragraph }}
      </p>
    </div>
    <p v-else class="text-muted mt-1.5 text-sm">
      {{ t('claims.incidents.detail.info.noDescription') }}
    </p>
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
