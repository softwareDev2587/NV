<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-info" class="text-primary size-5" />
        <span class="font-semibold">{{ t('claims.incidents.detail.status.title') }}</span>
      </div>
    </template>

    <IncidentStatusBadge :status="status" size="lg" />

    <template v-if="canUpdateStatus">
      <UFormField :label="t('claims.incidents.detail.status.change')" class="mt-4">
        <USelect v-model="selectedStatus" :items="statusOptions" value-key="value" class="w-full" />
      </UFormField>
      <UButton
        block
        icon="i-lucide-check"
        :label="
          isDirty
            ? t('claims.incidents.detail.status.save')
            : t('claims.incidents.detail.status.unchanged')
        "
        :disabled="!isDirty"
        :color="isDirty ? 'primary' : 'neutral'"
        :variant="isDirty ? 'solid' : 'soft'"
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

const isDirty = computed(() => selectedStatus.value !== status)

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
