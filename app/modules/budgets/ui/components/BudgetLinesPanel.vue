<template>
  <UCard :ui="{ root: 'h-full', body: 'flex flex-col gap-4' }">
    <h2 class="font-semibold">{{ t('budgets.lines.title') }}</h2>

    <p class="text-muted py-10 text-center text-sm">{{ t('budgets.lines.empty') }}</p>
  </UCard>
</template>

<script setup lang="ts">
const { t } = useI18n()
</script>
