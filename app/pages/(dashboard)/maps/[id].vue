<template>
  <div class="flex h-full w-full overflow-y-auto">
    <UDashboardPanel :ui="{ body: 'p-0 mb-10 sm:p-0 -mt-12' }">
      <template #header>
        <DashboardSubMenu class="bg-transparent border-0" :title="''">
          <template #left>
            <UButton icon="i-lucide-chevron-left" @click="router.back()" />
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
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <PlaceCommercialAssignment
                :commercial="selectedPlace?.commercial ?? null"
                :loading="loadingAssignment"
                :is-admin="isAdmin"
                :is-commercial="isCommercial"
                :current-user-id="user?.id ?? ''"
                @assign="selfAssignCommercial(true)"
                @unassign="unassignCommercial"
                @open-modal="openCommercialModal"
              />
              <PlaceBlacklistCard
                :place-id="selectedPlace?.id"
                :blacklisted="route.query.from === 'blacklist'"
              />
              <PlaceClientAssignment
                :is-client="selectedPlace?.isClient ?? false"
                :client-name="selectedPlace?.clientName ?? null"
                :client-id="selectedPlace?.clientId ?? null"
                :match-score="selectedPlace?.matchScore ?? 0"
                :match-status="selectedPlace?.matchStatus ?? 'NO_MATCH'"
                :loading="loadingClient"
                :can-manage="canManageClient"
                @validate="validateClient"
                @reject="rejectClient"
              />
            </div>
            <PlaceSelectCommercialModal
              v-model="showCommercialModal"
              :commercials="commercials"
              :loading="loadingCommercials"
              @select="adminAssignCommercial(true, $event.id)"
            />
            <PlaceBentoGrid :photos="selectedPlace?.photos || []" />
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              <PlaceReviews
                :reviews="selectedPlace?.reviews || []"
                :loading="loadingDetail"
                :user-rating-count="selectedPlace?.userRatingCount"
              />
              <PlaceReviewAnalyzer :body="reviewAnalyzerBody" :disabled="loadingDetail" />
            </div>
          </div>
        </div>
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'dashboard'
})

const route = useRoute()
const router = useRouter()

const {
  getPlaceDetail,
  selectedPlace,
  loadingDetail,
  loadingAssignment,
  loadingClient,
  adminAssignCommercial,
  selfAssignCommercial,
  unassignCommercial,
  commercials,
  loadingCommercials,
  fetchCommercials,
  canManageClient,
  validateClient,
  rejectClient,
  reviewAnalyzerBody
} = usePlaceDetail()
const { user, isAdmin, hasRole } = useAuth()

const isCommercial = computed(() => hasRole('commercial'))
const showCommercialModal = ref(false)

const openCommercialModal = async () => {
  showCommercialModal.value = true
  await fetchCommercials()
}

onMounted(async () => {
  const id = route.params.id as string
  if (id) {
    await getPlaceDetail(id)
  }
})
</script>
