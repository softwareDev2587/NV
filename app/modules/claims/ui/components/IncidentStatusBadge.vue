<template>
  <UBadge :color="COLOR_BY_STATUS[status]" variant="subtle" :size="size">
    {{ t(`claims.incidents.statuses.${status}`) }}
  </UBadge>
</template>

<script setup lang="ts">
import type { IncidentStatus } from '../../domain'

const { status, size = 'md' } = defineProps<{
  status: IncidentStatus
  size?: 'md' | 'lg'
}>()

const { t } = useI18n()

const COLOR_BY_STATUS: Record<IncidentStatus, 'warning' | 'info' | 'error' | 'success'> = {
  pending: 'warning',
  in_progress: 'info',
  rejected: 'error',
  closed: 'success'
}
</script>
