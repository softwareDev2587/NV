<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('commercialManagementPage.title')">
          <template #left>
            <UButton icon="i-heroicons-chevron-left-20-solid" @click="router.back()" />
          </template>
          <template #right>
            <UButton
              v-if="place"
              icon="i-heroicons-map"
              color="neutral"
              variant="ghost"
              :to="`/maps/${placeId}`"
            >
              {{ t('commercialPlaceDetail.viewOnMap') }}
            </UButton>
          </template>
        </DashboardSubMenu>
      </template>

      <template #body>
        <div v-if="loading" class="flex justify-center py-12">
          <UIcon
            name="i-heroicons-arrow-path"
            class="size-8 animate-spin text-(--ui-text-dimmed)"
          />
        </div>

        <div v-else-if="place" class="space-y-6">
          <div>
            <h1 class="text-xl sm:text-2xl font-bold">{{ place.name }}</h1>
            <a
              :href="googleMapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="text-sm text-primary flex items-center gap-1 mt-1 hover:underline"
            >
              <UIcon name="i-heroicons-map-pin" class="size-4" />
              {{ place.address }}
            </a>
          </div>

          <CommercialPlaceDetailStatus
            :commercial="currentCommercial"
            :current-status="currentStatus"
            :statuses="statuses"
            @update:status="handleStatusChange"
          />

          <CommercialPlaceDetailInteractionForm
            :saving="saving"
            @submit="handleCreateInteraction"
          />

          <CommercialPlaceDetailInteractionHistory :interactions="interactions" />
        </div>
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'dashboard',
  middleware: ['role'],
  allowedRoles: ['commercial']
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const toast = useToast()

useHead({
  title: t('commercialPlaceDetail.title')
})

const placeId = computed(() => route.params.id as string)

const {
  place,
  interactions,
  loading,
  saving,
  fetchPlaceInteractions,
  createInteraction,
  updateStatus
} = useCommercialPlaceDetail()

const { statuses, fetchStatuses, places, fetchPlaces } = useCommercialManagement()

const currentPlace = computed(() => places.value.find((p) => p.id === placeId.value))

const currentStatus = computed(() => currentPlace.value?.commercialStatus || '')
const currentCommercial = computed(() => currentPlace.value?.commercial || null)

const googleMapsUrl = computed(() => {
  if (!place.value?.address) return '#'
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.value.address)}`
})

const handleStatusChange = async (status: string) => {
  try {
    await updateStatus(placeId.value, status)
    await fetchPlaces()
    toast.add({
      title: t('commercialPlaceDetail.statusUpdated'),
      color: 'success'
    })
  } catch {
    /* */
  }
}

const handleCreateInteraction = async (payload: { type: string; comment: string }) => {
  try {
    await createInteraction(placeId.value, {
      id: crypto.randomUUID(),
      ...payload
    })
  } catch {
    /* */
  }
}

onMounted(async () => {
  await Promise.all([fetchPlaceInteractions(placeId.value), fetchStatuses(), fetchPlaces()])
})
</script>
