<template>
  <UCard class="self-start">
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-sparkles" class="size-5 text-primary" />
        <h3 class="text-lg font-semibold">{{ t('mapsPage.reviewAnalyzer.title') }}</h3>
      </div>
    </template>
    <AiChat
      class="h-96 md:h-[28rem]"
      endpoint="/api/ai/review-analyzer"
      :body="body"
      :placeholder="t('mapsPage.reviewAnalyzer.placeholder')"
      :empty-state="t('mapsPage.reviewAnalyzer.emptyState')"
      :disabled="disabled"
    />
  </UCard>
</template>

<script setup lang="ts">
defineProps<{
  body: () => Record<string, unknown>
  disabled: boolean
}>()

const { t } = useI18n()
</script>
