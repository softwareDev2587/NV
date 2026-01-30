<template>
  <div class="flex h-full w-full">
    <UDashboardPanel :ui="{ body: 'p-0 mb-10 sm:p-0' }">
      <template #header>
        <DashboardSubMenu :title="t('mapsPage.subtitle')">
          <template #right>
            <div class="flex gap-2 md:hidden">
              <UButton
                v-if="!showMapMobile"
                label="Mapa"
                icon="i-heroicons-map"
                size="sm"
                @click="showMapMobile = true"
              />
              <UButton
                v-else
                label="Ver lista"
                icon="i-heroicons-list-bullet"
                size="sm"
                @click="showMapMobile = false"
              />
            </div>
          </template>
        </DashboardSubMenu>
      </template>
      <template #body>
        <MapsProspection :showMapMobile="showMapMobile" />
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'dashboard'
})

const { t } = useI18n()
const showMapMobile = ref(false)

useHead({
  title: t('mapsPage.title')
})
</script>
