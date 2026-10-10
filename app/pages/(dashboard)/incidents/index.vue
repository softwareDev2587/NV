<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('claims.incidents.page.subtitle')" />
      </template>
      <template #body>
        <IncidentsTable
          v-model:client="client"
          v-model:phone-number="phoneNumber"
          v-model:date-from="dateFrom"
          v-model:date-to="dateTo"
          v-model:status="statusFilter"
          :incidents="incidents"
          :loading="loading"
          :page="page"
          :limit="limit"
          :total="total"
          @update:page="
            (p) => {
              page = p
              fetchIncidents()
            }
          "
        />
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

useHead({
  title: t('claims.incidents.page.title')
})

const {
  incidents,
  fetchIncidents,
  loading,
  page,
  limit,
  total,
  client,
  phoneNumber,
  dateFrom,
  dateTo,
  statusFilter
} = useIncidents()

onMounted(async () => {
  await fetchIncidents()
})
</script>
