<template>
  <UButton
    icon="i-lucide-filter-x"
    color="primary"
    variant="soft"
    :size="compact ? 'sm' : undefined"
    :class="compact ? 'ring ring-inset ring-primary/25' : undefined"
    :disabled="count === 0"
    :title="compact ? t('clearFilters.label') : undefined"
    :aria-label="
      count
        ? `${t('clearFilters.label')} (${t('clearFilters.badge', { n: count })})`
        : t('clearFilters.label')
    "
    @click="emit('clear')"
  >
    <template v-if="!compact">{{ t('clearFilters.label') }}</template>
    <UBadge v-if="count > 0" :label="count" color="primary" variant="subtle" size="sm" />
  </UButton>
</template>

<script setup lang="ts">
// `compact`: solo icono y número, para espacios reducidos como el catálogo de presupuestos
defineProps<{
  count: number
  compact?: boolean
}>()

const emit = defineEmits<{
  (e: 'clear'): void
}>()

const { t } = useI18n()
</script>
