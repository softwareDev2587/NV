<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('commercialManagementPage.subtitle')" />
      </template>
      <template #body>
        <CommercialManagementKpiList :counters="counters" class="mb-4" />
        <CommercialManagementTable
          v-model:q="q"
          v-model:status-filter="statusFilter"
          :places="places"
          :loading="loading"
          :page="page"
          :limit="limit"
          :total="total"
          :statuses="statuses"
          @update:page="
            (p) => {
              page = p
              fetchPlaces()
            }
          "
          @update:limit="
            (l) => {
              limit = l
              page = 1
              fetchPlaces()
            }
          "
          @select:place="goToDetail"
        />
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
import type { CommercialPlace } from '~/modules/commercial-management/domain'

definePageMeta({
  layout: 'dashboard',
  middleware: ['role'],
  allowedRoles: ['commercial']
})

const { t } = useI18n()
const router = useRouter()

useHead({
  title: t('commercialManagementPage.title')
})

const {
  places,
  counters,
  statuses,
  fetchPlaces,
  fetchStatuses,
  loading,
  page,
  limit,
  total,
  q,
  statusFilter
} = useCommercialManagement()

const goToDetail = (place: CommercialPlace) => {
  router.push(`/commercial-management/${place.id}`)
}

onMounted(async () => {
  await Promise.all([fetchPlaces(), fetchStatuses()])
})
</script>
