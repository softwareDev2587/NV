<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('commercialManagementPage.title')">
          <template #left>
            <UButton icon="i-lucide-chevron-left" @click="router.back()" />
          </template>
          <template #right>
            <UButton
              v-if="place"
              icon="i-lucide-map"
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
          <UIcon name="i-lucide-refresh-cw" class="size-8 animate-spin text-(--ui-text-dimmed)" />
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
              <UIcon name="i-lucide-map-pin" class="size-4" />
              {{ place.address }}
            </a>
          </div>

          <CommercialPlaceDetailStatus
            :commercial="currentCommercial"
            :current-status="currentStatus"
            :statuses="statuses"
            @update:status="updateStatus"
          />

          <CommercialPlaceDetailInteractionForm :saving="saving" @submit="createInteraction" />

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
  allowedRoles: ['admin', 'commercial']
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

useHead({
  title: t('commercialPlaceDetail.title')
})

const placeId = computed(() => route.params.id as string)

const {
  place,
  interactions,
  loading,
  saving,
  statuses,
  currentStatus,
  currentCommercial,
  googleMapsUrl,
  fetchDetail,
  createInteraction,
  updateStatus
} = useCommercialPlaceDetail(placeId)

onMounted(fetchDetail)
</script>
