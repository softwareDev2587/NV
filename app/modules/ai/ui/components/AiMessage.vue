<template>
  <div
    class="flex w-full"
    :class="from === 'user' ? 'justify-end' : 'justify-start'"
  >
    <div
      class="max-w-[80%] rounded-xl px-4 py-2.5 text-sm leading-relaxed break-words"
      :class="[bubbleClasses, from === 'user' ? 'whitespace-pre-wrap' : 'ai-prose']"
    >
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  from: 'user' | 'assistant'
}>()

const bubbleClasses = computed(() =>
  props.from === 'user'
    ? 'bg-primary-100 text-primary-900 dark:bg-primary-900 dark:text-primary-100 rounded-br-sm'
    : 'bg-(--ui-bg-elevated) text-(--ui-text) rounded-bl-sm'
)
</script>

<style scoped>
.ai-prose :deep(p) {
  margin: 0.25em 0;
}
.ai-prose :deep(p:first-child) {
  margin-top: 0;
}
.ai-prose :deep(p:last-child) {
  margin-bottom: 0;
}
.ai-prose :deep(ul),
.ai-prose :deep(ol) {
  margin: 0.25em 0;
  padding-left: 1.25em;
}
.ai-prose :deep(ul) {
  list-style-type: disc;
}
.ai-prose :deep(ol) {
  list-style-type: decimal;
}
.ai-prose :deep(li) {
  margin: 0.15em 0;
}
.ai-prose :deep(strong) {
  font-weight: 600;
}
.ai-prose :deep(h1),
.ai-prose :deep(h2),
.ai-prose :deep(h3),
.ai-prose :deep(h4) {
  font-weight: 600;
  margin: 0.5em 0 0.25em;
}
.ai-prose :deep(h1) { font-size: 1.15em; }
.ai-prose :deep(h2) { font-size: 1.1em; }
.ai-prose :deep(h3) { font-size: 1.05em; }
.ai-prose :deep(code) {
  background: var(--ui-bg-muted);
  padding: 0.1em 0.3em;
  border-radius: 0.25em;
  font-size: 0.9em;
}
.ai-prose :deep(blockquote) {
  border-left: 3px solid var(--ui-border);
  padding-left: 0.75em;
  margin: 0.25em 0;
  opacity: 0.85;
}
</style>
