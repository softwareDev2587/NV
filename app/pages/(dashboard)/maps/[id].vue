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
            <PlaceReviews
              :reviews="selectedPlace?.reviews || []"
              :loading="loadingDetail"
              :user-rating-count="selectedPlace?.userRatingCount"
            />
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

definePageMeta({
  layout: 'dashboard'
})

const route = useRoute()
const router = useRouter()

const { getPlaceDetail, selectedPlace, loadingDetail } = useMaps()

onMounted(async () => {
  const id = route.params.id as string
  if (id) {
    await getPlaceDetail(id)
  }
})
</script>
