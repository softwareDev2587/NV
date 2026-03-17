<template>
  <UCard>
    <template #header>
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <UIcon
            name="i-heroicons-building-storefront"
            class="size-5"
            :class="isClient ? 'text-green-500' : matchScoreColor(matchScore)"
          />
          <h3 class="text-lg font-semibold">
            {{ isClient ? t('mapsPage.client.title') : t('mapsPage.matchScore.title') }}
          </h3>
        </div>
        <span
          v-if="!isClient"
          class="text-lg font-bold"
          :class="matchScoreColor(matchScore)"
        >
          {{ matchScore }}%
        </span>
      </div>
    </template>

    <div v-if="isClient" class="flex flex-col items-start gap-3">
      <p class="text-sm text-green-600 font-medium">
        {{ t('mapsPage.client.linkedTo', { name: clientName }) }}
      </p>
      <UButton
        v-if="canManage"
        :loading="loading"
        color="error"
        variant="soft"
        size="sm"
        icon="i-heroicons-x-mark"
        @click="showRejectConfirm = true"
      >
        {{ t('mapsPage.client.rejectMatch') }}
      </UButton>
    </div>
    <div v-else class="flex flex-col items-start gap-3">
      <p class="text-sm text-gray-500">
        {{ t('mapsPage.matchScore.description') }}
      </p>
      <UButton
        v-if="canManage"
        :loading="loading"
        color="primary"
        variant="soft"
        size="sm"
        icon="i-heroicons-check"
        @click="$emit('validate')"
      >
        {{ t('mapsPage.client.validateMatch') }}
      </UButton>
    </div>

    <!-- Reject confirmation modal -->
    <UModal
      v-model:open="showRejectConfirm"
      :title="t('mapsPage.client.confirmRejectTitle')"
    >
      <template #body>
        <p class="text-sm text-gray-500">
          {{ t('mapsPage.client.confirmRejectDescription') }}
        </p>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="showRejectConfirm = false">
            {{ t('mapsPage.client.cancelButton') }}
          </UButton>
          <UButton :loading="loading" color="error" @click="handleReject">
            {{ t('mapsPage.client.confirmButton') }}
          </UButton>
        </div>
      </template>
    </UModal>
  </UCard>
</template>

<script setup lang="ts">
import { useMatchScore } from '~/modules/maps/ui/composables/useMatchScore'

const props = defineProps<{
  isClient: boolean
  clientName: string | null
  clientId: string | null
  matchScore: number
  matchStatus: 'AUTO_MATCH' | 'POSSIBLE_MATCH' | 'NO_MATCH'
  loading: boolean
  canManage: boolean
}>()

const emit = defineEmits<{
  validate: []
  reject: []
}>()

const { t } = useI18n()
const { matchScoreColor } = useMatchScore()

const showRejectConfirm = ref(false)

const handleReject = () => {
  showRejectConfirm.value = false
  emit('reject')
}
</script>
