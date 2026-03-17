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
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <PlaceCommercialAssignment
                :commercial="selectedPlace?.commercial ?? null"
                :loading="loadingAssignment"
                :is-admin="isAdmin"
                :is-commercial="isCommercial"
                :current-user-id="user?.id ?? ''"
                @assign="selfAssignCommercial(true)"
                @unassign="handleUnassign"
                @open-modal="openCommercialModal"
              />
              <UCard>
                <template #header>
                  <div class="flex items-center gap-2">
                    <UIcon name="i-heroicons-no-symbol" class="size-5 text-error" />
                    <h3 class="text-lg font-semibold">
                      {{ t('mapsPage.blacklist.detail.title') }}
                    </h3>
                  </div>
                </template>
                <div class="flex flex-col items-start gap-3">
                  <p class="text-sm text-gray-500">
                    {{
                      isBlacklisted
                        ? t('mapsPage.blacklist.detail.descriptionBlacklisted')
                        : t('mapsPage.blacklist.detail.description')
                    }}
                  </p>
                  <UButton
                    v-if="isBlacklisted"
                    :loading="blacklistLoading"
                    color="neutral"
                    variant="soft"
                    size="sm"
                    icon="i-heroicons-arrow-uturn-left"
                    @click="handleRemoveBlacklist"
                  >
                    {{ t('mapsPage.blacklist.detail.removeButton') }}
                  </UButton>
                  <UButton
                    v-else
                    :loading="blacklistLoading"
                    color="error"
                    variant="soft"
                    size="sm"
                    icon="i-heroicons-no-symbol"
                    @click="showBlacklistConfirm = true"
                  >
                    {{ t('mapsPage.blacklist.detail.addButton') }}
                  </UButton>
                </div>
              </UCard>
              <PlaceClientAssignment
                :is-client="selectedPlace?.isClient ?? false"
                :client-name="selectedPlace?.clientName ?? null"
                :client-id="selectedPlace?.clientId ?? null"
                :match-score="selectedPlace?.matchScore ?? 0"
                :match-status="selectedPlace?.matchStatus ?? 'NO_MATCH'"
                :loading="loadingClient"
                :can-manage="canManageClient"
                @validate="handleValidateClient"
                @reject="handleRejectClient"
              />
            </div>
            <PlaceSelectCommercialModal
              v-model="showCommercialModal"
              :commercials="commercials"
              :loading="loadingCommercials"
              @select="onCommercialSelected"
            />
            <UModal
              v-model:open="showBlacklistConfirm"
              :title="t('mapsPage.blacklist.detail.confirmTitle')"
            >
              <template #body>
                <p class="text-sm text-gray-500">
                  {{ t('mapsPage.blacklist.detail.confirmDescription') }}
                </p>
              </template>
              <template #footer>
                <div class="flex w-full justify-end gap-2">
                  <UButton color="neutral" variant="ghost" @click="showBlacklistConfirm = false">
                    {{ t('mapsPage.blacklist.detail.cancelButton') }}
                  </UButton>
                  <UButton :loading="blacklistLoading" color="error" @click="handleBlacklist">
                    {{ t('mapsPage.blacklist.detail.confirmButton') }}
                  </UButton>
                </div>
              </template>
            </UModal>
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
import { useAuth } from '~/modules/auth/ui/composables/useAuth'
import { useBlacklist } from '~/modules/maps/ui/composables/useBlacklist'
import PlaceReviews from '~/modules/maps/ui/components/PlaceReviews.vue'
import PlaceBentoGrid from '~/modules/maps/ui/components/PlaceBentoGrid.vue'
import PlaceInfoSummary from '~/modules/maps/ui/components/PlaceInfoSummary.vue'
import PlaceCommercialAssignment from '~/modules/maps/ui/components/PlaceCommercialAssignment.vue'
import PlaceSelectCommercialModal from '~/modules/maps/ui/components/PlaceSelectCommercialModal.vue'
import AiChat from '~/modules/ai/ui/components/AiChat.vue'
import PlaceClientAssignment from '~/modules/maps/ui/components/PlaceClientAssignment.vue'

definePageMeta({
  layout: 'dashboard'
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const {
  getPlaceDetail,
  selectedPlace,
  loadingDetail,
  loadingAssignment,
  loadingClient,
  adminAssignCommercial,
  selfAssignCommercial,
  toggleClientAssignment,
  commercials,
  loadingCommercials,
  fetchCommercials
} = useMaps()
const { user, isAdmin, hasRole } = useAuth()
const { addToBlacklist, removeFromBlacklist, loading: blacklistLoading } = useBlacklist()

const isBlacklisted = ref(route.query.from === 'blacklist')

const isCommercial = computed(() => hasRole('commercial'))
const showCommercialModal = ref(false)
const showBlacklistConfirm = ref(false)

const openCommercialModal = async () => {
  showCommercialModal.value = true
  await fetchCommercials()
}

const onCommercialSelected = (commercial: { id: string }) => {
  adminAssignCommercial(true, commercial.id)
}

const handleUnassign = () => {
  if (isAdmin.value) {
    adminAssignCommercial(false, null)
  } else {
    selfAssignCommercial(false)
  }
}

const handleBlacklist = async () => {
  const placeId = selectedPlace.value?.id
  if (!placeId) return
  const success = await addToBlacklist(placeId)
  showBlacklistConfirm.value = false
  if (success) {
    toast.add({
      title: t('mapsPage.blacklist.detail.addSuccess'),
      color: 'success'
    })
    router.back()
  }
}

const handleRemoveBlacklist = async () => {
  const placeId = selectedPlace.value?.id
  if (!placeId) return
  const success = await removeFromBlacklist(placeId)
  if (success) {
    isBlacklisted.value = false
    toast.add({
      title: t('mapsPage.blacklist.detail.removeSuccess'),
      color: 'success'
    })
  }
}

const hasMatchCandidate = computed(() => !!selectedPlace.value?.clientId)

const canManageClient = computed(() => {
  if (!hasMatchCandidate.value) return false
  const score = selectedPlace.value?.matchScore ?? 0
  if (score >= 90) return true
  return hasRole(['coordinator', 'admin'])
})

const handleValidateClient = () => {
  const clientId = selectedPlace.value?.clientId
  const placeId = selectedPlace.value?.id
  if (!clientId || !placeId) return
  toggleClientAssignment(clientId, placeId, false)
}

const handleRejectClient = () => {
  const clientId = selectedPlace.value?.clientId
  const placeId = selectedPlace.value?.id
  if (!clientId || !placeId) return
  toggleClientAssignment(clientId, placeId, true)
}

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
