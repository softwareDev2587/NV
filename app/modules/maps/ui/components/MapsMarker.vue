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
          [colors.activeBorder]: isSelected || isHovered,
          [colors.activeBg]: isSelected || isHovered,
          'scale-125 -translate-y-2 z-50': isSelected || isHovered,
          [colors.border]: !isSelected && !isHovered,
          'group-hover:scale-110 group-hover:-translate-y-1': !isSelected && !isHovered
        }"
      >
        <div
          class="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
          :class="(isSelected || isHovered) ? colors.activeBg : colors.bg"
        >
          <UIcon
            name="i-mdi-silverware"
            class="w-5 h-5 transition-colors"
            :class="(isSelected || isHovered) ? colors.activeIcon : colors.icon"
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
import type { Place } from '../../domain'
import { usePinColor } from '../composables/usePinColor'

const props = defineProps<{
  prospect: Place
  isHovered?: boolean
  isSelected?: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle-select'): void
}>()

const router = useRouter()
const { getPinColors } = usePinColor()

const colors = computed(() => getPinColors(props.prospect))

const navigateToDetail = () => {
  router.push(`/maps/${props.prospect.id}`)
}
</script>
