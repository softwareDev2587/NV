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
        class="bg-white rounded-full p-1 shadow-md border-2 transform transition-transform duration-200"
        :class="{
          'border-orange-500': prospect.types.includes('restaurant') && !isHovered,
          'border-purple-500': prospect.types.includes('bar') && !isHovered,
          'border-primary-600 bg-primary-50': isHovered,
          'scale-125 -translate-y-2 z-50': isHovered,
          'group-hover:scale-110 group-hover:-translate-y-1': !isHovered
        }"
      >
        <div
          class="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center transition-colors"
          :class="{ 'bg-primary-100': isHovered }"
        >
          <UIcon
            v-if="prospect.types.includes('restaurant')"
            name="i-heroicons-cake"
            class="w-5 h-5 transition-colors"
            :class="isHovered ? 'text-primary-600' : 'text-orange-500'"
          />
          <UIcon
            v-else
            name="i-heroicons-beaker"
            class="w-5 h-5 transition-colors"
            :class="isHovered ? 'text-primary-600' : 'text-purple-500'"
          />
        </div>
      </div>

      <!-- Tooltip -->
      <div
        class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[150px] transition-opacity pointer-events-none z-50"
        :class="{
          'opacity-100': isHovered,
          'opacity-0 group-hover:opacity-100': !isHovered
        }"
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
  isHovered?: boolean
}>()
</script>
