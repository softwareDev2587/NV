<template>
  <UButton
    icon="i-lucide-filter-x"
    color="neutral"
    variant="outline"
    :disabled="count === 0"
    :aria-label="
      count ? `${t('clearFilters.label')} (${t('clearFilters.badge', { n: count })})` : undefined
    "
    @click="emit('clear')"
  >
    {{ t('clearFilters.label') }}
    <UBadge v-if="count > 0" :label="count" color="primary" variant="subtle" size="sm" />
  </UButton>
</template>

<script setup lang="ts">
defineProps<{
  count: number
}>()

const emit = defineEmits<{
  (e: 'clear'): void
}>()

const { t } = useI18n()
</script>
