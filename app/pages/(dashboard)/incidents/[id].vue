<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('claims.incidents.page.detailTitle')">
          <template #left>
            <UButton
              icon="i-lucide-arrow-left"
              color="neutral"
              variant="ghost"
              :aria-label="t('claims.incidents.page.title')"
              @click="goBack"
            />
          </template>
        </DashboardSubMenu>
      </template>
      <template #body>
        <UCard>
          <p class="text-sm text-muted">
            {{ t('claims.incidents.page.placeholder') }}
          </p>
        </UCard>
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
  title: t('claims.incidents.page.detailTitle')
})

const goBack = () => {
  navigateTo('/incidents')
}
</script>
