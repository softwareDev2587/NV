import {
  buildSessionBudgetCommercialOption,
  type BudgetClientOption,
  type BudgetCommercialOption
} from '../../domain'
import { addDaysToInputDate, toInputDate } from '~/modules/shared/utils/date'

const BUDGET_VALIDITY_DAYS = 7

export const useBudgetHeader = () => {
  const client = ref<BudgetClientOption | null>(null)
  // Nombre libre cuando el cliente no está dado de alta: no crea ningún cliente.
  const manualClientName = ref('')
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
    manualClientName.value = ''
    commercial.value = sessionCommercial()
    date.value = toInputDate(new Date())
    attention.value = ''
  }

  return {
    client,
    manualClientName,
    commercial,
    date,
    validUntil,
    attention,
    reset
  }
}
