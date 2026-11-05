<template>
  <UBadge :color="COLOR_BY_STATUS[status]" variant="subtle">
    {{ t(`claims.incidents.statuses.${status}`) }}
  </UBadge>
</template>

<script setup lang="ts">
import type { IncidentStatus } from '../domain'

const { status } = defineProps<{
  status: IncidentStatus
}>()

const { t } = useI18n()

const COLOR_BY_STATUS: Record<IncidentStatus, 'warning' | 'info' | 'error' | 'success'> = {
  pending: 'warning',
  in_progress: 'info',
  rejected: 'error',
  closed: 'success'
}
</script>
