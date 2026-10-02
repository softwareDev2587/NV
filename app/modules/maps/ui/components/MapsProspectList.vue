<template>
  <div class="flex-1 overflow-y-auto p-4">
    <div v-if="loading" class="space-y-4">
      <USkeleton v-for="n in 3" :key="n" class="h-24 w-full" />
    </div>

    <div v-else-if="hasSearched && prospects.length > 0" class="space-y-4">
      <UCard
        v-for="prospect in prospects"
        :key="prospect.id"
        class="hover:ring-1 hover:ring-primary-500 transition-all cursor-pointer"
        @click="goToProspectDetail(prospect.id)"
        @mouseenter="emit('hover:prospect', prospect.id)"
        @mouseleave="emit('hover:prospect', null)"
      >
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h4 class="font-bold text-gray-900 dark:text-white min-w-0 truncate">
              {{ prospect.name }}
            </h4>
            <div class="flex items-center gap-2 shrink-0">
              <span
                class="text-xs font-semibold whitespace-nowrap"
                :class="matchScoreColor(prospect.matchScore)"
              >
                {{ prospect.matchScore }}%
              </span>
              <span
                v-if="getPinStatus(prospect) === 'my-client'"
                class="flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap text-blue-500"
              >
                <UIcon name="i-heroicons-check-badge" class="w-3.5 h-3.5" />
                {{ $t('mapsPage.client.myClient') }}
              </span>
              <span
                v-else-if="getPinStatus(prospect) === 'client'"
                class="flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap text-green-500"
              >
                <UIcon name="i-heroicons-check-badge" class="w-3.5 h-3.5" />
                {{ $t('mapsPage.client.isClient') }}
              </span>
              <span
                v-else-if="getPinStatus(prospect) === 'assigned-to-me'"
                class="flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap text-coter-500"
              >
                <UIcon name="i-heroicons-user-circle" class="w-3.5 h-3.5" />
                {{ $t('mapsPage.commercial.assignedToMe') }}
              </span>
              <span
                v-else-if="getPinStatus(prospect) === 'assigned-to-other'"
                class="flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap text-primary-500"
              >
                <UIcon name="i-heroicons-user-circle" class="w-3.5 h-3.5" />
                {{ $t('mapsPage.commercial.assignedToOther') }}
              </span>
              <span
                v-else
                class="flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap text-cosec-300"
              >
                <UIcon name="i-heroicons-user-group-20-solid" class="w-3.5 h-3.5" />
                {{ $t('mapsPage.commercial.noCommercial') }}
              </span>
            </div>
          </div>
          <p class="text-gray-500 dark:text-gray-400 flex items-center gap-1">
            <UIcon name="i-heroicons-map-pin" class="size-4 flex-shrink-0" />
            <span class="truncate">{{ prospect.address }}</span>
          </p>
          <div class="grid grid-cols-2 gap-2">
            <UBadge variant="outline" class="justify-center">
              <span class="truncate block text-center">{{ prospect.primaryType }}</span>
            </UBadge>

            <div class="flex items-center justify-center gap-1 text-gray-500 dark:text-gray-400">
              <UIcon name="i-heroicons-map-pin" class="w-4 h-4 flex-shrink-0" />
              <span class="text-xs font-medium truncate">
                {{
                  typeof prospect.distance === 'number'
                    ? prospect.distance.toFixed(1)
                    : prospect.distance
                }}
                km
              </span>
            </div>

            <div class="flex items-center justify-center gap-1">
              <UIcon
                name="i-heroicons-star-20-solid"
                class="w-4 h-4 text-yellow-500 flex-shrink-0"
              />
              <span class="text-sm font-medium">{{ prospect.rating }}</span>
            </div>

            <div class="flex items-center justify-center gap-1 text-gray-500 dark:text-gray-400">
              <UIcon name="i-heroicons-user-circle" class="w-4 h-4 flex-shrink-0" />
              <span class="text-xs font-medium truncate">
                {{ prospect.commercialName || $t('mapsPage.commercial.noCommercial') }}
              </span>
            </div>
          </div>
        </div>
      </UCard>
    </div>

    <div v-else-if="hasSearched" class="text-center mt-10">
      <UIcon name="i-heroicons-face-frown" class="w-10 h-10 mb-2" />
      <p>{{ $t('mapsPage.prospection.noResults') }}</p>
    </div>

    <div v-else class="text-center mt-10">
      <UIcon name="i-heroicons-map" class="w-12 h-12 mb-2 opacity-50" />
      <p>{{ $t('mapsPage.prospection.startSearch') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Place } from '../../domain'
import { useMatchScore } from '../../ui/composables/useMatchScore'
import { usePinColor } from '../../ui/composables/usePinColor'

const { push } = useRouter()
const { matchScoreColor } = useMatchScore()
const { getPinStatus } = usePinColor()

defineProps<{
  prospects: Place[]
  loading: boolean
  hasSearched: boolean
}>()

const emit = defineEmits<{
  (e: 'hover:prospect', id: string | null): void
}>()

const goToProspectDetail = (id: string) => {
  push(`/maps/${id}`)
}
</script>
