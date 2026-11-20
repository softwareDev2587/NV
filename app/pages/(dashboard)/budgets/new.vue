<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('budgets.page.subtitle')" />
      </template>
      <template #body>
        <UAlert
          v-if="savedBudget"
          color="success"
          variant="subtle"
          icon="i-lucide-circle-check"
          :title="t('budgets.saved.title', { number: savedBudget.number })"
          :description="t('budgets.saved.description')"
        />

        <BudgetHeader
          v-model:client="client"
          v-model:manual-client-name="manualClientName"
          v-model:commercial="commercial"
          v-model:date="date"
          v-model:attention="attention"
          :valid-until="validUntil"
          :readonly="isSaved"
        />

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-[21rem_minmax(0,1fr)]">
          <BudgetCatalog
            :added-product-ids="addedProductIds"
            :client-id="client?.id"
            :readonly="isSaved"
            @add="addProduct"
          />
          <BudgetLinesPanel
            :lines="lines"
            :general-discount="generalDiscount"
            :summary="summary"
            :below-minimum-count="belowMinimumCount"
            :has-errors="hasErrors"
            :readonly="isSaved"
            :rejected-lines="rejectedLines"
            @update-line="onUpdateLine"
            @apply-price="onApplyPrice"
            @remove="onRemoveLine"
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
            :saving="saving"
            :saved="isSaved"
            @save="saveBudget"
            @new="newBudget"
            @view="openPreview"
            @email="exportDocument(sendByEmail)"
            @download="exportDocument(download)"
          />
        </div>
      </template>
    </UDashboardPanel>

    <BudgetClientChangeModal
      v-model:open="clientChangeOpen"
      @confirm="confirmClientChange"
      @cancel="cancelClientChange"
    />

    <BudgetPreviewModal
      v-model:blob="previewBlob"
      :downloading="loadingAction === 'download'"
      @download="exportDocument(download)"
    />
  </div>
</template>

<script setup lang="ts">
import {
  buildBudgetDocumentClient,
  buildBudgetDocumentFromDetail,
  resolveBudgetExportBlockReason,
  type BudgetDocument,
  type BudgetLinePatch
} from '~/modules/budgets/domain'
import type { CreateBudgetCommand } from '~/modules/budgets/infra'

definePageMeta({
  layout: 'dashboard',
  middleware: ['role'],
  allowedRoles: ['admin', 'commercial']
})

const { t } = useI18n()
const toast = useToast()
const route = useRoute()
const router = useRouter()

useHead({
  title: t('budgets.page.title')
})

const header = useBudgetHeader()
const { client, manualClientName, commercial, date, validUntil, attention } = header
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
  updateGeneralDiscount,
  reset: resetLines
} = useBudgetLines()
const {
  savedBudget,
  saving,
  rejectedLines,
  save,
  clearRejected,
  reset: resetSave
} = useBudgetSave()
const { loadingAction, generateBlob, download, sendByEmail } = useBudgetPdf()

const isSaved = computed(() => !!savedBudget.value)

// Cambiar de cliente con líneas pide confirmación y, al aceptar, las vacía.
const {
  open: clientChangeOpen,
  confirm: confirmClientChange,
  cancel: cancelClientChange
} = useBudgetClientGuard(
  client,
  () => lines.value.length > 0,
  () => resetLines()
)

// Con ?from=recommender se consumen una sola vez los productos que dejó el recomendador.
const { consume: consumePreload } = useBudgetPreload()

onMounted(() => {
  if (route.query.from !== 'recommender') return

  const products = consumePreload()
  products.forEach(addProduct)
  if (products.length) {
    toast.add({
      title: t('budgets.preload.added', { n: products.length }, products.length),
      color: 'success',
      icon: 'i-lucide-circle-check'
    })
  }

  const { from: _from, ...query } = route.query
  router.replace({ query })
})

const blockReason = computed(() =>
  resolveBudgetExportBlockReason({
    linesCount: lines.value.length,
    hasErrors: hasErrors.value,
    client: client.value,
    manualClientName: manualClientName.value,
    commercial: commercial.value,
    saved: isSaved.value
  })
)

// La marca de rechazo del servidor desaparece al editar o eliminar la línea.
const onUpdateLine = (productId: string, patch: BudgetLinePatch) => {
  clearRejected(productId)
  updateLine(productId, patch)
}
const onApplyPrice = (productId: string, price: number) => {
  clearRejected(productId)
  applyPrice(productId, price)
}
const onRemoveLine = (productId: string) => {
  clearRejected(productId)
  removeLine(productId)
}

// El servidor admite como mucho 2 decimales.
const round2 = (value: number) => Math.round(value * 100) / 100

const buildCommand = (): CreateBudgetCommand | null => {
  const manualName = manualClientName.value.trim()
  if ((!client.value && !manualName) || !commercial.value) return null
  return {
    ...(client.value ? { clientId: client.value.id } : { clientName: manualName }),
    commercialId: commercial.value.id,
    date: date.value,
    attention: attention.value,
    lines: lines.value.map((line) => ({
      productId: line.productId,
      saleMode: line.saleMode,
      quantity: line.quantity,
      price: round2(line.price),
      discountPercent: round2(line.discountPercent),
      discountAmount: round2(line.discountAmount),
      promotionId: line.promotionId
    })),
    generalDiscount: {
      percent: round2(generalDiscount.value.percent),
      amount: round2(generalDiscount.value.amount)
    }
  }
}

const saveBudget = async () => {
  const command = buildCommand()
  if (!command || (blockReason.value && blockReason.value !== 'notSaved')) return
  if (await save(command)) {
    toast.add({
      title: t('budgets.export.saved', { number: savedBudget.value?.number }),
      color: 'success',
      icon: 'i-lucide-circle-check'
    })
  }
}

const newBudget = () => {
  resetSave()
  header.reset()
  resetLines()
}

// El PDF recién guardado puede llevar la ficha completa del cliente seleccionado en el formulario.
const clientSnapshot = computed(() =>
  client.value ? buildBudgetDocumentClient(client.value.client) : null
)

const budgetDocument = computed<BudgetDocument | null>(() =>
  savedBudget.value
    ? buildBudgetDocumentFromDetail(
        savedBudget.value,
        t('budgets.list.pendingClient'),
        clientSnapshot.value
      )
    : null
)

const previewBlob = ref<Blob | null>(null)

const exportDocument = (action: (document: BudgetDocument) => Promise<unknown>) => {
  if (budgetDocument.value) action(budgetDocument.value)
}

const openPreview = async () => {
  if (!budgetDocument.value) return
  previewBlob.value = await generateBlob(budgetDocument.value)
}
</script>
