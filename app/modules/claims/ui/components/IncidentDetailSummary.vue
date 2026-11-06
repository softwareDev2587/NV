<template>
  <header>
    <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
      <h1 class="text-xl font-bold tabular-nums sm:text-2xl">{{ incident.incidentNumber }}</h1>
      <IncidentStatusBadge :status="incident.status" size="lg" />
    </div>

    <dl class="text-muted mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
      <div class="flex items-center gap-1.5">
        <UIcon name="i-lucide-clipboard-list" class="size-4" />
        <dt class="sr-only">{{ t('claims.incidents.detail.summary.deliveryNoteLabel') }}</dt>
        <dd class="tabular-nums">
          {{
            t('claims.incidents.detail.summary.deliveryNoteNumber', {
              number: `${incident.deliveryNoteSeries} / ${incident.deliveryNoteNumber}`
            })
          }}
        </dd>
      </div>
      <div class="flex items-center gap-1.5">
        <UIcon name="i-lucide-calendar" class="size-4" />
        <dt class="sr-only">{{ t('claims.incidents.detail.summary.createdAtLabel') }}</dt>
        <dd>
          {{
            t('claims.incidents.detail.summary.createdAt', {
              date: formatDateLong(incident.createdAt),
              time: formatTime(incident.createdAt)
            })
          }}
          <span class="text-toned">· {{ formatTimeAgo(incident.createdAt) }}</span>
        </dd>
      </div>
    </dl>
  </header>
</template>

<script setup lang="ts">
import type { IncidentDetail } from '../../domain'
import { formatDateLong, formatTime, formatTimeAgo } from '~/modules/shared/utils/date'

defineProps<{
  incident: IncidentDetail
}>()

const { t } = useI18n()
</script>
