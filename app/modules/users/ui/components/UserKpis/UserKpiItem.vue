<template>
  <UCard class="hover:shadow-md transition-shadow duration-300">
    <div class="flex items-center justify-between">
      <div>
        <p class="text-3xl font-bold text-gray-900 dark:text-white">
          {{ kpi.total }}
        </p>
        <p class="text-sm font-medium text-gray-500 dark:text-gray-400">
          {{ $t(kpi.labelKey) }}
        </p>
      </div>
      <UIcon :name="kpi.iconName" class="text-4xl" :class="kpi.iconColor" />
    </div>
  </UCard>
</template>

<script setup lang="ts">
const props = defineProps<{
  kpi: {
    total: number
    iconName: string
    labelKey: string
    iconColor: string
  }
}>()
</script>
