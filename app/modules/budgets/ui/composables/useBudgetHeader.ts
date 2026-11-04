import { buildPendingBudgetClientOption, type BudgetClientOption } from '../../domain'
import { addDaysToInputDate, toInputDate } from '~/modules/shared/utils/date'

const BUDGET_VALIDITY_DAYS = 7

export const useBudgetHeader = () => {
  const { t } = useI18n()

  const client = ref<BudgetClientOption | null>(
    buildPendingBudgetClientOption(t('budgets.header.pendingClient'))
  )
  const date = ref(toInputDate(new Date()))
  const validUntil = computed(() => addDaysToInputDate(date.value, BUDGET_VALIDITY_DAYS))
  const attention = ref('')

  return {
    client,
    date,
    validUntil,
    attention
  }
}
