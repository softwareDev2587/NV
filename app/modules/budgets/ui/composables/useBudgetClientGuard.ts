import type { BudgetClientOption } from '../../domain'

type PendingClient = { client: BudgetClientOption | null }

/**
 * Cambiar de cliente con líneas añadidas pide confirmación: sus promociones y precios especiales
 * dependen del cliente. Al confirmar se vacían las líneas; al cancelar se restaura el anterior.
 */
export const useBudgetClientGuard = (
  client: Ref<BudgetClientOption | null>,
  hasLines: () => boolean,
  onConfirm: () => void
) => {
  // Último cliente aceptado: al que se vuelve si se cancela
  const confirmedClient = ref<BudgetClientOption | null>(client.value)
  const pending = ref<PendingClient | null>(null)

  watch(client, (next) => {
    if (next?.id === confirmedClient.value?.id) return

    if (!hasLines()) {
      confirmedClient.value = next
      return
    }

    pending.value = { client: next }
    client.value = confirmedClient.value
  })

  const confirm = () => {
    if (!pending.value) return
    confirmedClient.value = pending.value.client
    client.value = pending.value.client
    pending.value = null
    onConfirm()
  }

  const cancel = () => {
    pending.value = null
  }

  const open = computed({
    get: () => !!pending.value,
    set: (value) => {
      if (!value) cancel()
    }
  })

  return { open, confirm, cancel }
}
