<template>
  <div
    class="flex w-full"
    :class="from === 'user' ? 'justify-end' : 'justify-start'"
  >
    <div
      class="max-w-[80%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words"
      :class="bubbleClasses"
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
