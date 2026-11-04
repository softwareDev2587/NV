<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('budgets.page.subtitle')" />
      </template>
      <template #body>
        <BudgetHeader
          v-model:client="client"
          v-model:date="date"
          v-model:attention="attention"
          :valid-until="validUntil"
        />

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <BudgetCatalog :added-product-ids="addedProductIds" />
          <BudgetLinesPanel />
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

useHead({
  title: t('budgets.page.title')
})

const { client, date, validUntil, attention } = useBudgetHeader()

// SPEC 06 conecta aquí las líneas del presupuesto y el evento `add` del catálogo.
const addedProductIds = new Set<string>()
</script>
