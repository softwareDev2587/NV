<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('budgets.page.subtitle')" />
      </template>
      <template #body>
        <BudgetHeader
          v-model:client="client"
          v-model:commercial="commercial"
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
            :has-errors="hasErrors"
            @update-line="updateLine"
            @apply-price="applyPrice"
            @remove="removeLine"
            @update-general-discount="updateGeneralDiscount"
          />
        </div>
      </template>
      <template #footer>
        <!-- El scroll lo hace el contenedor de la página: sticky mantiene la barra visible. -->
        <div class="border-default bg-default sticky bottom-0 z-10 border-t px-4 py-3 sm:px-6">
          <BudgetActionsBar
            :summary="summary"
            :has-errors="hasErrors"
            :block-reason="blockReason"
            :loading-action="loadingAction"
            @view="openPreview"
            @email="exportDocument(sendByEmail)"
            @download="exportDocument(download)"
          />
        </div>
      </template>
    </UDashboardPanel>

    <BudgetPreviewModal
      v-model:blob="previewBlob"
      :downloading="loadingAction === 'download'"
      @download="exportDocument(download)"
    />
  </div>
</template>

<script setup lang="ts">
import {
  buildBudgetDocument,
  resolveBudgetExportBlockReason,
  type BudgetDocument
} from '~/modules/budgets/domain'

definePageMeta({
  layout: 'dashboard',
  middleware: ['role'],
  allowedRoles: ['admin', 'commercial']
})

const { t } = useI18n()

useHead({
  title: t('budgets.page.title')
})

const { client, commercial, date, validUntil, attention } = useBudgetHeader()
const {
  lines,
  generalDiscount,
  summary,
  addedProductIds,
  belowMinimumCount,
  hasErrors,
  addProduct,
  removeLine,
  updateLine,
  applyPrice,
  updateGeneralDiscount
} = useBudgetLines()
const { loadingAction, generateBlob, download, sendByEmail } = useBudgetPdf()

const blockReason = computed(() =>
  resolveBudgetExportBlockReason({
    linesCount: lines.value.length,
    hasErrors: hasErrors.value,
    client: client.value,
    commercial: commercial.value
  })
)

const budgetDocument = computed<BudgetDocument | null>(() => {
  if (blockReason.value || !client.value) return null
  return buildBudgetDocument({
    client: client.value,
    commercialName: commercial.value?.label,
    pendingClientName: t('budgets.header.pendingTag'),
    date: date.value,
    validUntil: validUntil.value,
    attention: attention.value,
    lines: lines.value,
    summary: summary.value
  })
})

const previewBlob = ref<Blob | null>(null)

const exportDocument = (action: (document: BudgetDocument) => Promise<unknown>) => {
  if (budgetDocument.value) action(budgetDocument.value)
}

const openPreview = async () => {
  if (!budgetDocument.value) return
  previewBlob.value = await generateBlob(budgetDocument.value)
}
</script>
