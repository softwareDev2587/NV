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
      <p v-if="overStockCount > 0">
        {{ t('budgets.errorsAlert.overStock', { count: overStockCount }) }}
      </p>
    </template>
  </UAlert>
</template>

<script setup lang="ts">
defineProps<{
  belowMinimumCount: number
  overStockCount: number
}>()

const { t } = useI18n()
</script>
