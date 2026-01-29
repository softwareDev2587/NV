<template>
  <div class="flex-1 overflow-y-auto p-4 bg-gray-50">
    <div v-if="loading" class="space-y-4">
      <USkeleton class="h-24 w-full" v-for="n in 3" :key="n" />
    </div>

    <div v-else-if="hasSearched && prospects.length > 0" class="space-y-4">
      <UCard
        v-for="prospect in prospects"
        :key="prospect.id"
        :ui="{ body: { padding: 'p-3' } }"
        class="cursor-pointer hover:ring-2 hover:ring-primary-500 transition-all"
      >
        <div class="flex justify-between items-start">
          <div>
            <h4 class="font-bold text-gray-900">{{ prospect.name }}</h4>
            <p class="text-sm text-gray-500 mt-1 flex items-center gap-1">
              <UIcon name="i-heroicons-map-pin" class="w-3 h-3" />
              {{ prospect.address }}
            </p>
            <UBadge size="xs" color="gray" variant="soft" class="mt-2 capitalize">
              {{ prospect.type }}
            </UBadge>
          </div>
        </div>
      </UCard>
    </div>

    <div v-else-if="hasSearched" class="text-center text-gray-500 mt-10">
      <UIcon name="i-heroicons-face-frown" class="w-10 h-10 mb-2" />
      <p>No se encontraron resultados</p>
    </div>

    <div v-else class="text-center text-gray-400 mt-10">
      <UIcon name="i-heroicons-map" class="w-12 h-12 mb-2 opacity-50" />
      <p>Realiza una búsqueda para ver los resultados</p>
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
</script>
