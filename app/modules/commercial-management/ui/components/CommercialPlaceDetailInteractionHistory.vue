<template>
  <div class="space-y-4">
    <h3 class="text-lg font-semibold">
      {{ t('commercialPlaceDetail.interactionHistory') }}
    </h3>

    <p v-if="!interactions.length" class="text-sm text-(--ui-text-dimmed)">
      {{ t('commercialPlaceDetail.noInteractions') }}
    </p>

    <UCard
      v-for="(interaction, index) in interactions"
      :key="index"
      :ui="{ root: 'bg-default ring ring-default rounded-lg overflow-hidden' }"
    >
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
        <div class="flex items-center gap-2">
          <div
            class="flex items-center justify-center size-7 rounded-full"
            :class="getInteractionBg(interaction.type)"
          >
            <UIcon
              :name="getInteractionIcon(interaction.type)"
              class="text-sm"
              :class="getInteractionColor(interaction.type)"
            />
          </div>
          <span class="font-semibold text-sm capitalize">
            {{ t(`commercialPlaceDetail.interactionTypes.${interaction.type.toLowerCase()}`) }}
          </span>
        </div>
        <span class="text-xs text-(--ui-text-dimmed)">
          {{ formatDate(interaction.createdAt) }}
        </span>
      </div>
      <p class="text-xs text-(--ui-text-dimmed) mt-2">
        {{ t('commercialPlaceDetail.commercialLabel') }}: {{ interaction.commercial.name }}
        {{ interaction.commercial.surname }}
      </p>
      <p class="text-sm mt-1 text-(--ui-text-muted)">
        {{ interaction.comment }}
      </p>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import type { PlaceInteraction } from '../composables/useCommercialPlaceDetail'
import { formatDate } from '~/modules/shared/utils/date'

defineProps<{
  interactions: PlaceInteraction[]
}>()

const { t } = useI18n()

const getInteractionIcon = (type: string) => {
  const icons: Record<string, string> = {
    VISIT: 'i-heroicons-map-pin',
    CALL: 'i-heroicons-phone',
    MESSAGE: 'i-heroicons-chat-bubble-left'
  }
  return icons[type] || 'i-heroicons-chat-bubble-left'
}

const getInteractionColor = (type: string) => {
  const colors: Record<string, string> = {
    VISIT: 'text-info',
    CALL: 'text-success',
    MESSAGE: 'text-warning'
  }
  return colors[type] || 'text-neutral'
}

const getInteractionBg = (type: string) => {
  const colors: Record<string, string> = {
    VISIT: 'bg-info/10',
    CALL: 'bg-success/10',
    MESSAGE: 'bg-warning/10'
  }
  return colors[type] || 'bg-neutral/10'
}
</script>
