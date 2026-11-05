<template>
  <div
    class="divide-default ring-default divide-y rounded-xl ring lg:flex lg:divide-x lg:divide-y-0"
  >
    <div v-for="cell in cells" :key="cell.label" class="flex flex-1 items-center gap-3 p-4">
      <div class="bg-elevated flex size-10 shrink-0 items-center justify-center rounded-lg">
        <UIcon :name="cell.icon" class="text-muted size-5" />
      </div>
      <div class="min-w-0">
        <p class="text-muted text-xs font-medium tracking-wide uppercase">{{ cell.label }}</p>
        <p class="truncate font-semibold">{{ cell.value }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { IncidentDetail } from '../../domain'
import { formatDateLong, formatTime } from '~/modules/shared/utils/date'

const { incident } = defineProps<{
  incident: IncidentDetail
}>()

const { t } = useI18n()

const cells = computed(() => [
  {
    label: t('claims.incidents.detail.summary.incidentNumber'),
    value: incident.incidentNumber,
    icon: 'i-lucide-hash'
  },
  {
    label: t('claims.incidents.detail.summary.deliveryNoteNumber'),
    value: `${incident.deliveryNoteSeries} / ${incident.deliveryNoteNumber}`,
    icon: 'i-lucide-clipboard-list'
  },
  {
    label: t('claims.incidents.detail.summary.createdAt'),
    value: formatDateLong(incident.createdAt),
    icon: 'i-lucide-calendar'
  },
  {
    label: t('claims.incidents.detail.summary.registeredAt'),
    value: formatTime(incident.createdAt),
    icon: 'i-lucide-clock'
  }
])
</script>
