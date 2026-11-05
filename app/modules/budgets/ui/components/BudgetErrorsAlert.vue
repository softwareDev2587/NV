<template>
  <UAlert
    color="error"
    variant="subtle"
    icon="i-lucide-triangle-alert"
    :description="t('budgets.errorsAlert.description')"
  >
    <template #title>
      <p v-if="belowMinimumCount > 0">
        {{ t('budgets.errorsAlert.belowMinimum', { count: belowMinimumCount }) }}
      </p>
    </template>
  </UAlert>
</template>

<script setup lang="ts">
defineProps<{
  belowMinimumCount: number
}>()

const { t } = useI18n()
</script>
