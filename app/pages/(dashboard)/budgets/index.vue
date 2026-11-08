<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('budgets.list.subtitle')">
          <template #right>
            <UButton
              color="primary"
              size="lg"
              icon="i-lucide-plus"
              :label="t('budgets.list.newBudget')"
              @click="navigateTo('/budgets/new')"
            />
          </template>
        </DashboardSubMenu>
      </template>
      <template #body>
        <BudgetsTable
          v-model:q="q"
          v-model:status-filter="statusFilter"
          :budgets="budgets"
          :loading="loading"
          :opening-id="loadingBudgetId"
          :page="page"
          :limit="limit"
          :total="total"
          @update:page="
            (p) => {
              page = p
              fetchBudgets()
            }
          "
          @update:limit="
            (l) => {
              limit = l
              page = 1
              fetchBudgets()
            }
          "
          @select="(budget) => openPreview(budget.id)"
        />
      </template>
    </UDashboardPanel>

    <BudgetPreviewModal
      v-model:blob="previewBlob"
      :downloading="downloading"
      @download="downloadPreview"
    />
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
  title: t('budgets.list.title')
})

const { budgets, fetchBudgets, loading, page, limit, total, q, statusFilter } = useBudgets()
const { previewBlob, loadingBudgetId, downloading, openPreview, downloadPreview } =
  useBudgetPreview()

onMounted(fetchBudgets)
</script>
