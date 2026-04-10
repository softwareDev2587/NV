<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <UCard>
      <template #header>
        <span class="text-sm font-medium text-(--ui-text-dimmed)">
          {{ t('commercialPlaceDetail.currentStatus') }}
        </span>
      </template>
      <USelect
        v-model="selectedStatus"
        :items="statusOptions"
        value-key="value"
        class="w-full"
      />
    </UCard>
    <UCard>
      <template #header>
        <span class="text-sm font-medium text-(--ui-text-dimmed)">
          {{ t('commercialPlaceDetail.assignedCommercial') }}
        </span>
      </template>
      <div v-if="commercial" class="flex items-center gap-3">
        <UAvatar :text="initials" size="sm" />
        <div>
          <p class="font-medium text-sm">{{ commercial.fullName }}</p>
          <p class="text-xs text-(--ui-text-dimmed)">{{ commercial.email }}</p>
        </div>
      </div>
      <p v-else class="text-sm text-(--ui-text-dimmed) italic">
        {{ t('commercialManagementTable.noCommercial') }}
      </p>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import type { CommercialPlace } from '~/modules/commercial-management/domain'

const props = defineProps<{
  commercial: CommercialPlace['commercial']
  currentStatus: string
  statuses: string[]
}>()

const emit = defineEmits<{
  'update:status': [status: string]
}>()

const { t } = useI18n()

const selectedStatus = computed({
  get: () => props.currentStatus,
  set: (value) => emit('update:status', value)
})

const statusOptions = computed(() =>
  props.statuses.map((status) => ({
    label: t(`commercialStatuses.${status}`),
    value: status
  }))
)

const initials = computed(() => {
  if (!props.commercial?.name) return '?'
  return `${props.commercial.name[0]}${props.commercial.surname[0]}`.toUpperCase()
})
</script>
