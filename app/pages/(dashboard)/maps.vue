<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('mapsPage.subtitle')"> </DashboardSubMenu>
      </template>
      <template #body> </template>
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
