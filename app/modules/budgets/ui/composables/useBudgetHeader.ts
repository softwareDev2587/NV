import {
  buildSessionBudgetCommercialOption,
  type BudgetClientOption,
  type BudgetCommercialOption
} from '../../domain'
import { addDaysToInputDate, toInputDate } from '~/modules/shared/utils/date'

const BUDGET_VALIDITY_DAYS = 7

export const useBudgetHeader = () => {
  const client = ref<BudgetClientOption | null>(null)
  const { user, isCommercial } = useAuth()
  const sessionCommercial = () =>
    isCommercial.value && user.value ? buildSessionBudgetCommercialOption(user.value) : null
  const commercial = ref<BudgetCommercialOption | null>(sessionCommercial())
  const date = ref(toInputDate(new Date()))
  const validUntil = computed(() => addDaysToInputDate(date.value, BUDGET_VALIDITY_DAYS))
  const attention = ref('')

  // «Nuevo presupuesto»: cabecera como al abrir la página.
  const reset = () => {
    client.value = null
    commercial.value = sessionCommercial()
    date.value = toInputDate(new Date())
    attention.value = ''
  }

  return {
    client,
    commercial,
    date,
    validUntil,
    attention,
    reset
  }
}
