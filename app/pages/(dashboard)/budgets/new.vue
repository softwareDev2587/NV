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
          <BudgetCatalog :added-product-ids="addedProductIds" @add="addProduct" />
          <BudgetLinesPanel
            :lines="lines"
            :general-discount="generalDiscount"
            :summary="summary"
            :below-minimum-count="belowMinimumCount"
            :over-stock-count="overStockCount"
            :has-errors="hasErrors"
            @update-line="updateLine"
            @apply-price="applyPrice"
            @remove="removeLine"
            @update-general-discount="updateGeneralDiscount"
          />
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
const {
  lines,
  generalDiscount,
  summary,
  addedProductIds,
  belowMinimumCount,
  overStockCount,
  hasErrors,
  addProduct,
  removeLine,
  updateLine,
  applyPrice,
  updateGeneralDiscount
} = useBudgetLines()
</script>
