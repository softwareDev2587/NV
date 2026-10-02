<template>
  <div>
    <div class="flex gap-2">
      <span
        v-for="segment in total"
        :key="segment"
        class="h-1 flex-1 rounded-full"
        :class="
          segment <= current ? 'bg-copri-700 dark:bg-copri-300' : 'bg-copri-200 dark:bg-copri-900'
        "
      />
    </div>
    <p class="text-muted mt-3 text-xs font-medium tracking-[0.2em] uppercase">
      {{ $t('claims.stepper.step', { current, total }) }}
    </p>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    current: number
    total?: number
  }>(),
  {
    total: 3
  }
)
</script>
