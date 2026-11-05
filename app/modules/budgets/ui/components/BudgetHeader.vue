<template>
  <UCard>
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
      <UFormField>
        <template #label>
          <span class="flex items-center gap-2">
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

      <UFormField>
        <template #label>
          <span>{{ t('budgets.header.commercial') }} <span class="text-error">*</span></span>
        </template>
        <BudgetCommercialSelect v-model="commercial" />
      </UFormField>

      <UFormField :label="t('budgets.header.date')">
        <UInput v-model="date" type="date" class="w-full" />
      </UFormField>

      <UFormField :label="t('budgets.header.validUntil')">
        <UInput :model-value="formatInputDate(validUntil)" disabled class="w-full" />
      </UFormField>

      <UFormField :label="t('budgets.header.attention')">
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

const { t } = useI18n()
</script>
