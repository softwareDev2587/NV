<template>
  <div class="flex-1 overflow-y-auto p-4 bg-gray-50">
    <div v-if="loading" class="space-y-4">
      <USkeleton class="h-24 w-full" v-for="n in 3" :key="n" />
    </div>

    <div v-else-if="hasSearched && prospects.length > 0" class="space-y-4">
      <UCard
        v-for="prospect in prospects"
        :key="prospect.id"
        class="hover:ring-1 hover:ring-primary-500 transition-all cursor-pointer"
        @mouseenter="emit('hover:prospect', prospect.id)"
        @mouseleave="emit('hover:prospect', null)"
      >
        <div class="space-y-1">
          <h4 class="font-bold text-gray-900 line-clamp-1">{{ prospect.name }}</h4>
          <p class="text-gray-500 flex items-center gap-1">
            <UIcon name="i-heroicons-map-pin" />
            {{ prospect.address }}
          </p>
          <UBadge variant="outline">
            {{ prospect.primaryType }}
          </UBadge>
        </div>
      </UCard>
    </div>

    <div v-else-if="hasSearched" class="text-center text-gray-500 mt-10">
      <UIcon name="i-heroicons-face-frown" class="w-10 h-10 mb-2" />
      <p>{{ $t('mapsPage.prospection.noResults') }}</p>
    </div>

    <div v-else class="text-center text-gray-400 mt-10">
      <UIcon name="i-heroicons-map" class="w-12 h-12 mb-2 opacity-50" />
      <p>{{ $t('mapsPage.prospection.startSearch') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
// We use any for now for the prospect type as defined in useMaps
defineProps<{
  prospects: any[]
  loading: boolean
  hasSearched: boolean
}>()

const emit = defineEmits<{
  (e: 'hover:prospect', id: string | null): void
}>()
</script>
