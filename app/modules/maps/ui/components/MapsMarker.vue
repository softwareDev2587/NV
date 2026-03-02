<template>
  <CustomMarker
    :options="{
      position: { lat: prospect.location.latitude, lng: prospect.location.longitude },
      anchorPoint: 'BOTTOM_CENTER',
      zIndex: isSelected || isHovered ? 999 : 1
    }"
  >
    <div class="relative group cursor-pointer" @click.stop="emit('toggle-select')">
      <!-- Pin Design -->
      <div
        class="bg-white rounded-full p-1 shadow-md border-2 transform transition-transform duration-200"
        :class="{
          'border-primary-600 bg-primary-50 scale-125 -translate-y-2 z-50': isSelected || isHovered,
          'border-primary-500': !isSelected && !isHovered,
          'group-hover:scale-110 group-hover:-translate-y-1': !isSelected && !isHovered
        }"
      >
        <div
          class="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center transition-colors"
          :class="{ 'bg-primary-100': isSelected || isHovered }"
        >
          <UIcon
            name="i-mdi-silverware"
            class="w-5 h-5 transition-colors"
            :class="isSelected || isHovered ? 'text-primary-600' : 'text-primary-500'"
          />
        </div>
      </div>

      <!-- Tooltip -->
      <div
        v-if="isSelected"
        class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[150px] transition-opacity z-[999] pointer-events-auto"
        @click.stop="navigateToDetail"
      >
        <div
          class="bg-gray-900 text-white text-xs rounded py-1 px-2 shadow-lg hover:bg-gray-800 cursor-pointer"
        >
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

const props = defineProps<{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  prospect: any
  isHovered?: boolean
  isSelected?: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle-select'): void
}>()

const router = useRouter()

const navigateToDetail = () => {
  router.push(`/maps/${props.prospect.id}`)
}
</script>
