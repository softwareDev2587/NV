<template>
  <div class="flex h-full w-full">
    <UDashboardPanel :ui="{ body: 'p-0 sm:p-0' }">
      <template #header>
        <DashboardSubMenu :title="t('mapsPage.subtitle')"> </DashboardSubMenu>
      </template>
      <template #body>
        <MapsProspection />
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'dashboard'
})

const { t } = useI18n()

useHead({
  title: t('mapsPage.title')
})
</script>
