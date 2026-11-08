<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('clientsPage.subtitle')" />
      </template>
      <template #body>
        <ClientsTable
          :filters="filters"
          :clients="clients"
          :loading="loading"
          :page="page"
          :limit="limit"
          :total="total"
          @clear:filters="clearFilters"
          @update:page="
            (p) => {
              page = p
              fetchClients()
            }
          "
          @update:limit="
            (l) => {
              limit = l
              page = 1
              fetchClients()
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
  title: t('clientsPage.title')
})

const { clients, fetchClients, loading, page, limit, total, filters, clearFilters } = useClients()

onMounted(async () => {
  await fetchClients()
})
</script>
