<template>
  <div class="w-full overflow-hidden">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('ai.title')" />
      </template>
      <template #body>
        <AiChat class="h-[calc(100vh-7rem)]" />
      </template>
    </UDashboardPanel>
  </div>
</template>

<script lang="ts" setup>
definePageMeta({
  layout: 'dashboard'
})

const { t } = useI18n()
</script>
