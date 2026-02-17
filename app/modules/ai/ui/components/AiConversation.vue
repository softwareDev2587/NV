<template>
  <div ref="containerRef" class="flex-1 overflow-y-auto" @scroll="onScroll">
    <div class="flex flex-col gap-4 p-4">
      <slot />
    </div>

    <Transition name="fade">
      <button
        v-if="showScrollButton"
        :aria-label="t('ai.scrollToBottom')"
        class="sticky bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center justify-center size-8 rounded-full bg-(--ui-bg-elevated) shadow-md border border-(--ui-border) text-(--ui-text-muted) hover:text-(--ui-text) transition-colors cursor-pointer"
        @click="scrollToBottom"
      >
        <UIcon name="i-lucide-arrow-down" class="size-4" />
      </button>
    </Transition>
  </div>
</template>

<script setup lang="ts">
const { t } = useI18n()

const containerRef = ref<HTMLElement | null>(null)
const showScrollButton = ref(false)
const isAutoScrolling = ref(false)
const isNearBottom = ref(true)

function onScroll() {
  if (isAutoScrolling.value) return
  const el = containerRef.value
  if (!el) return
  const threshold = 100
  isNearBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < threshold
  showScrollButton.value = !isNearBottom.value
}

function scrollToBottom() {
  const el = containerRef.value
  if (!el) return
  isAutoScrolling.value = true
  el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  setTimeout(() => {
    isAutoScrolling.value = false
    showScrollButton.value = false
  }, 300)
}

defineExpose({ scrollToBottom, isNearBottom })
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
