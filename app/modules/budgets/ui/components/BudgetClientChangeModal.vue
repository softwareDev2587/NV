<template>
  <UModal
    v-model:open="open"
    :title="t('budgets.clientChange.title')"
    :description="t('budgets.clientChange.description')"
  >
    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton color="neutral" variant="ghost" @click="emit('cancel')">
          {{ t('budgets.clientChange.cancel') }}
        </UButton>
        <UButton @click="emit('confirm')">
          {{ t('budgets.clientChange.confirm') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
  (e: 'confirm' | 'cancel'): void
}>()

const { t } = useI18n()
</script>
