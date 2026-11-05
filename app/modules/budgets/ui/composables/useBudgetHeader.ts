import {
  buildPendingBudgetClientOption,
  buildSessionBudgetCommercialOption,
  type BudgetClientOption,
  type BudgetCommercialOption
} from '../../domain'
import { addDaysToInputDate, toInputDate } from '~/modules/shared/utils/date'

const BUDGET_VALIDITY_DAYS = 7

export const useBudgetHeader = () => {
  const { t } = useI18n()

  const client = ref<BudgetClientOption | null>(
    buildPendingBudgetClientOption(t('budgets.header.pendingClient'))
  )
  const { user, isCommercial } = useAuth()
  const commercial = ref<BudgetCommercialOption | null>(
    isCommercial.value && user.value ? buildSessionBudgetCommercialOption(user.value) : null
  )
  const date = ref(toInputDate(new Date()))
  const validUntil = computed(() => addDaysToInputDate(date.value, BUDGET_VALIDITY_DAYS))
  const attention = ref('')

  return {
    client,
    commercial,
    date,
    validUntil,
    attention
  }
}
