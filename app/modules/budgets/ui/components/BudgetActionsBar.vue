<template>
  <div class="flex w-full flex-col gap-2">
    <p
      v-if="blockReason"
      id="budget-export-block-reason"
      role="status"
      class="border-warning/40 bg-warning/10 flex items-center gap-2 self-end rounded-md border px-3 py-1.5 text-sm font-medium text-amber-800 dark:text-amber-200"
    >
      <UIcon name="i-lucide-triangle-alert" class="text-warning size-4 shrink-0" />
      {{ blockMessage }}
    </p>

    <div class="flex w-full items-center justify-between gap-3">
      <dl class="flex items-center gap-4 text-xs">
        <div
          v-for="item in compactItems"
          :key="item.label"
          class="hidden items-baseline gap-1 sm:flex"
        >
          <dt class="text-muted">{{ item.label }}</dt>
          <dd class="font-medium">{{ formatCurrency(item.value) }}</dd>
        </div>
        <USeparator orientation="vertical" class="hidden h-6 sm:block" />
        <div class="flex items-baseline gap-2">
          <dt class="text-muted uppercase">{{ t('budgets.export.compactSummary.total') }}</dt>
          <dd
            class="text-lg font-bold sm:text-xl"
            :class="hasErrors ? 'text-error' : 'text-primary'"
          >
            {{ formatCurrency(summary.total) }}
          </dd>
        </div>
      </dl>

      <!-- Los botones desactivados no reciben hover: el tooltip va sobre el contenedor.
         En móvil los botones son solo icono para que la barra no desborde. -->
      <UTooltip :text="blockMessage" :disabled="!blockReason">
        <div class="flex shrink-0 items-center gap-2">
          <UButton
            v-if="saved"
            icon="i-lucide-file-plus"
            :aria-label="t('budgets.saved.newBudget')"
            color="neutral"
            variant="outline"
            @click="emit('new')"
          >
            <span class="hidden sm:inline">{{ t('budgets.saved.newBudget') }}</span>
          </UButton>
          <UButton
            v-else
            icon="i-lucide-save"
            :aria-label="t('budgets.export.save')"
            :aria-describedby="saveBlocked ? 'budget-export-block-reason' : undefined"
            :disabled="saveBlocked"
            :loading="saving"
            @click="emit('save')"
          >
            <span class="hidden sm:inline">{{ t('budgets.export.save') }}</span>
          </UButton>
          <UButton
            icon="i-lucide-eye"
            :aria-label="t('budgets.export.view')"
            color="neutral"
            variant="outline"
            :aria-describedby="blockReason ? 'budget-export-block-reason' : undefined"
            :disabled="isDisabled('view')"
            :loading="loadingAction === 'view'"
            @click="emit('view')"
          >
            <span class="hidden sm:inline">{{ t('budgets.export.view') }}</span>
          </UButton>
          <UButton
            icon="i-lucide-mail"
            :aria-label="t('budgets.export.email')"
            color="neutral"
            variant="outline"
            :aria-describedby="blockReason ? 'budget-export-block-reason' : undefined"
            :disabled="isDisabled('email')"
            :loading="loadingAction === 'email'"
            @click="emit('email')"
          >
            <span class="hidden sm:inline">{{ t('budgets.export.email') }}</span>
          </UButton>
          <UButton
            icon="i-lucide-download"
            :aria-label="t('budgets.export.pdf')"
            :aria-describedby="blockReason ? 'budget-export-block-reason' : undefined"
            :disabled="isDisabled('download')"
            :loading="loadingAction === 'download'"
            @click="emit('download')"
          >
            <span class="hidden sm:inline">{{ t('budgets.export.pdf') }}</span>
          </UButton>
        </div>
      </UTooltip>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { BudgetExportBlockReason, BudgetSummary } from '../../domain'
import type { BudgetPdfAction } from '../composables/useBudgetPdf'
import { formatCurrency } from '~/modules/shared/utils/currency'

const props = defineProps<{
  summary: BudgetSummary
  hasErrors: boolean
  blockReason: BudgetExportBlockReason | null
  loadingAction: BudgetPdfAction | null
  saving: boolean
  saved: boolean
}>()

const emit = defineEmits<{
  save: []
  new: []
  view: []
  email: []
  download: []
}>()

const { t } = useI18n()

const compactItems = computed(() => [
  { label: t('budgets.export.compactSummary.subtotal'), value: props.summary.linesSubtotal },
  { label: t('budgets.export.compactSummary.taxableBase'), value: props.summary.taxableBase },
  { label: t('budgets.export.compactSummary.vat'), value: props.summary.vat }
])

const blockMessage = computed(() =>
  props.blockReason ? t(`budgets.export.blocked.${props.blockReason}`) : ''
)

// 'notSaved' solo bloquea Ver, Email y PDF; Guardar se bloquea por el resto de motivos.
const saveBlocked = computed(
  () => (!!props.blockReason && props.blockReason !== 'notSaved') || props.saving
)

// Mientras se genera un PDF, el resto de acciones también se bloquean.
const isDisabled = (action: BudgetPdfAction) =>
  !!props.blockReason || (props.loadingAction !== null && props.loadingAction !== action)
</script>
