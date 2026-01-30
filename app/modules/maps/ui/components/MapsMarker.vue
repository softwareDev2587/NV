<template>
  <!-- Using CustomMarker to render custom HTML content -->
  <CustomMarker
    :options="{
      position: { lat: prospect.location.latitude, lng: prospect.location.longitude },
      anchorPoint: 'BOTTOM_CENTER'
    }"
  >
    <div class="relative group cursor-pointer">
      <!-- Pin Design -->
      <div
        class="bg-white rounded-full p-1 shadow-md border-2 border-primary-500 transform transition-transform group-hover:scale-110 group-hover:-translate-y-1"
        :class="{
          'border-orange-500': prospect.types.includes('restaurant'),
          'border-purple-500': prospect.types.includes('bar')
        }"
      >
        <div class="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
          <UIcon
            v-if="prospect.types.includes('restaurant')"
            name="i-heroicons-cake"
            class="w-5 h-5 text-orange-500"
          />
          <UIcon v-else name="i-heroicons-beaker" class="w-5 h-5 text-purple-500" />
        </div>
      </div>

      <!-- Tooltip -->
      <div
        class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[150px] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50"
      >
        <div class="bg-gray-900 text-white text-xs rounded py-1 px-2 shadow-lg">
          {{ prospect.name }}
        </div>
        <!-- Arrow -->
        <div
          class="w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-t-4 border-t-gray-900 absolute left-1/2 -translate-x-1/2 top-full"
        ></div>
      </div>
    </div>
  </CustomMarker>
</template>

<script setup lang="ts">
import { CustomMarker } from 'vue3-google-map'

defineProps<{
  prospect: any
}>()
</script>
