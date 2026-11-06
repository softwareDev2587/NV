<template>
  <UCard :ui="{ body: 'p-4 sm:p-4' }">
    <div
      class="grid grid-cols-1 gap-x-4 gap-y-4 md:max-[1359px]:grid-cols-2 min-[1360px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1.7fr)_10.5rem_9.5rem_minmax(0,1.2fr)]"
    >
      <UFormField :ui="fieldUi">
        <template #label>
          <span class="flex items-center gap-2 whitespace-nowrap">
            <span>{{ t('budgets.header.client') }} <span class="text-error">*</span></span>
            <UBadge
              v-if="client?.type === 'pending'"
              color="warning"
              variant="subtle"
              size="sm"
              icon="i-lucide-user-round-plus"
            >
              {{ t('budgets.header.pendingTag') }}
              <UButton
                icon="i-lucide-x"
                color="warning"
                variant="link"
                size="xs"
                class="p-0"
                :aria-label="t('budgets.header.clearClient')"
                @click="client = null"
              />
            </UBadge>
          </span>
        </template>
        <BudgetClientSelect v-model="client" />
      </UFormField>

      <UFormField :ui="fieldUi">
        <template #label>
          <span>{{ t('budgets.header.commercial') }} <span class="text-error">*</span></span>
        </template>
        <BudgetCommercialSelect v-model="commercial" />
      </UFormField>

      <UFormField :label="t('budgets.header.date')" :ui="fieldUi">
        <UInput v-model="date" type="date" class="w-full" />
      </UFormField>

      <UFormField :label="t('budgets.header.validUntil')" :ui="fieldUi">
        <p class="text-muted flex h-8 items-center text-sm">{{ formatInputDate(validUntil) }}</p>
      </UFormField>

      <UFormField :label="t('budgets.header.attention')" :ui="fieldUi">
        <UInput
          v-model="attention"
          :placeholder="t('budgets.header.attentionPlaceholder')"
          class="w-full"
        />
      </UFormField>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import type { BudgetClientOption, BudgetCommercialOption } from '../../domain'
import { formatInputDate } from '~/modules/shared/utils/date'

defineProps<{
  validUntil: string
}>()

const client = defineModel<BudgetClientOption | null>('client', { required: true })
const commercial = defineModel<BudgetCommercialOption | null>('commercial', { required: true })
const date = defineModel<string>('date', { required: true })
const attention = defineModel<string>('attention', { required: true })

// Etiquetas con la misma altura para que los controles queden alineados en una línea
const fieldUi = { labelWrapper: 'min-h-6 items-center' }

const { t } = useI18n()
</script>
