<template>
  <div class="flex h-full w-full">
    <UDashboardPanel :ui="{ body: 'p-0 mb-10 sm:p-0' }">
      <template #header>
        <DashboardSubMenu :title="t('mapsPage.subtitle')">
          <template #right>
            <div class="flex gap-2">
              <UButton
                :label="t('mapsPage.blacklist.navButton')"
                icon="i-lucide-ban"
                size="sm"
                color="neutral"
                variant="ghost"
                @click="navigateTo('/maps/blacklist')"
              />
              <UButton
                v-if="!showMapMobile"
                :label="t('mapsPage.prospection.showMap')"
                icon="i-lucide-map"
                size="sm"
                class="md:hidden"
                @click="showMapMobile = true"
              />
              <UButton
                v-else
                :label="t('mapsPage.prospection.showList')"
                icon="i-lucide-list"
                size="sm"
                class="md:hidden"
                @click="showMapMobile = false"
              />
            </div>
          </template>
        </DashboardSubMenu>
      </template>
      <template #body>
        <MapsProspection :show-map-mobile="showMapMobile" />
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
