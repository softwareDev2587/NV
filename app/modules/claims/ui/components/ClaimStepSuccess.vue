<template>
  <div class="flex flex-col items-center text-center">
    <UIcon name="i-lucide-circle-check" class="text-coter-500 size-16" />

    <h1 class="mt-6 text-3xl leading-tight font-bold uppercase">
      {{ $t('claims.success.title') }}
    </h1>
    <p class="text-muted mt-3">{{ $t('claims.success.subtitle') }}</p>

    <p class="text-muted mt-10 text-xs font-medium tracking-[0.2em] uppercase">
      {{ $t('claims.success.trackingLabel') }}
    </p>
    <p class="text-copri-700 dark:text-copri-300 mt-2 text-2xl font-bold">
      {{ trackingNumber }}
    </p>

    <UButton size="lg" block class="mt-10" @click="emit('reset')">
      {{ $t('claims.success.backHomeCta') }}
    </UButton>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  trackingNumber: string
}>()

const emit = defineEmits<{
  reset: []
}>()
</script>
