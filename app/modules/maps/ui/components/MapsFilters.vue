<template>
  <div
    class="p-4 shadow-xs border-b border-cosec-100 dark:border-gray-800 bg-white dark:bg-gray-900"
  >
    <h3 class="font-semibold text-lg text-gray-900 dark:text-white mb-3">
      {{ t('mapsPage.prospection.title') }}
    </h3>

    <div class="space-y-4">
      <div class="flex gap-2">
        <UFormField :label="t('mapsPage.prospection.searchZone')" class="w-full">
          <UInput
            class="w-full"
            icon="i-heroicons-magnifying-glass"
            :model-value="searchQuery"
            :placeholder="t('mapsPage.prospection.searchZonePlaceholder')"
            @update:model-value="emit('update:searchQuery', $event)"
          />
        </UFormField>
        <UButton
          icon="i-heroicons-map-pin"
          variant="soft"
          class="self-end"
          @click="emit('geolocate')"
        />
      </div>

      <UFormField
        :label="`${t('mapsPage.prospection.searchRadius')}: ${radius < 1 ? Math.round(radius * 1000) + ' m' : radius + ' km'}`"
      >
        <USlider
          :model-value="radius"
          @update:model-value="emit('update:radius', $event ?? 0.1)"
          :min="0.1"
          :max="50"
          :step="0.1"
        />
      </UFormField>

      <UButton
        block
        :label="t('mapsPage.prospection.searchButton')"
        :loading="loading"
        @click="emit('search')"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
const { t } = useI18n()

defineProps<{
  searchQuery: string
  radius: number
  loading: boolean
}>()

const emit = defineEmits<{
  (e: 'update:searchQuery', value: string): void
  (e: 'update:radius', value: number): void
  (e: 'geolocate'): void
  (e: 'search'): void
}>()
</script>
