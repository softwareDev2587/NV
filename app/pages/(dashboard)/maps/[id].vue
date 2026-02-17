<template>
  <div class="flex h-full w-full overflow-y-auto">
    <UDashboardPanel :ui="{ body: 'p-0 mb-10 sm:p-0 -mt-12' }">
      <template #header>
        <DashboardSubMenu class="bg-transparent border-0" :title="''">
          <template #left>
            <UButton icon="i-heroicons-chevron-left-20-solid" @click="router.back()" />
          </template>
        </DashboardSubMenu>
      </template>

      <template #body>
        <div class="flex flex-col">
          <PlaceCover
            :photo="selectedPlace?.photos?.[0]"
            :name="selectedPlace?.name"
            :address="selectedPlace?.address"
            :description="selectedPlace?.description"
          />
          <div class="px-6 pb-10 pt-6 space-y-8">
            <PlaceInfoSummary
              :address="selectedPlace?.address"
              :phone="selectedPlace?.phone"
              :rating="selectedPlace?.rating"
              :google-maps-uri="selectedPlace?.googleMapsUri"
              :price-level="selectedPlace?.priceLevel"
            />
            <PlaceBentoGrid :photos="selectedPlace?.photos || []" />
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              <PlaceReviews
                :reviews="selectedPlace?.reviews || []"
                :loading="loadingDetail"
                :user-rating-count="selectedPlace?.userRatingCount"
              />
              <UCard class="self-start">
                <template #header>
                  <div class="flex items-center gap-2">
                    <UIcon name="i-lucide-sparkles" class="size-5 text-primary" />
                    <h3 class="text-lg font-semibold">{{ t('mapsPage.reviewAnalyzer.title') }}</h3>
                  </div>
                </template>
                <AiChat
                  class="h-96 md:h-[28rem]"
                  endpoint="/api/ai/review-analyzer"
                  :body="reviewAnalyzerBody"
                  :placeholder="t('mapsPage.reviewAnalyzer.placeholder')"
                  :empty-state="t('mapsPage.reviewAnalyzer.emptyState')"
                  :disabled="loadingDetail"
                />
              </UCard>
            </div>
          </div>
        </div>
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
import { useMaps } from '~/modules/maps/ui/composables/useMaps'
import PlaceReviews from '~/modules/maps/ui/components/PlaceReviews.vue'
import PlaceBentoGrid from '~/modules/maps/ui/components/PlaceBentoGrid.vue'
import PlaceInfoSummary from '~/modules/maps/ui/components/PlaceInfoSummary.vue'
import AiChat from '~/modules/ai/ui/components/AiChat.vue'

definePageMeta({
  layout: 'dashboard'
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const { getPlaceDetail, selectedPlace, loadingDetail } = useMaps()

const reviewAnalyzerBody = () => ({
  context: {
    reviews: selectedPlace.value?.reviews || [],
    restaurantName: selectedPlace.value?.name || ''
  }
})

onMounted(async () => {
  const id = route.params.id as string
  if (id) {
    await getPlaceDetail(id)
  }
})
</script>
