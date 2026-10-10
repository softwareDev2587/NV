<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-info" class="text-primary size-5" />
        <span class="font-semibold">{{ t('claims.incidents.detail.status.title') }}</span>
      </div>
    </template>

    <div class="flex items-center justify-between gap-3">
      <span class="text-muted text-sm">{{ t('claims.incidents.detail.status.current') }}</span>
      <IncidentStatusBadge :status="status" />
    </div>

    <template v-if="canUpdateStatus">
      <USeparator class="my-4" />

      <p class="text-muted text-xs font-medium tracking-wide uppercase">
        {{ t('claims.incidents.detail.status.change') }}
      </p>
      <USelect
        v-model="selectedStatus"
        :items="statusOptions"
        value-key="value"
        class="mt-2 w-full"
      />
      <UButton
        block
        icon="i-lucide-check"
        :label="t('claims.incidents.detail.status.save')"
        :loading="saving"
        class="mt-3"
        @click="emit('save', selectedStatus)"
      />
    </template>
  </UCard>
</template>

<script setup lang="ts">
import type { IncidentStatus } from '../../domain'

const { status, canUpdateStatus, saving } = defineProps<{
  status: IncidentStatus
  canUpdateStatus: boolean
  saving: boolean
}>()

const emit = defineEmits<{
  (e: 'save', status: IncidentStatus): void
}>()

const { t } = useI18n()

const selectedStatus = ref<IncidentStatus>(status)

watch(
  () => status,
  (value) => {
    selectedStatus.value = value
  }
)

const statusOptions = computed(() =>
  (['pending', 'in_progress', 'rejected', 'closed'] as IncidentStatus[]).map((value) => ({
    label: t(`claims.incidents.statuses.${value}`),
    value
  }))
)
</script>
