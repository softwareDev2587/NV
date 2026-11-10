<template>
  <div class="flex flex-col h-full" :class="$attrs.class">
    <AiConversation ref="scrollContainer">
      <template v-if="chat.messages.length === 0">
        <div
          class="flex flex-col items-center justify-center h-full text-center text-(--ui-text-muted) gap-2 py-12"
        >
          <UIcon name="i-lucide-message-square" class="size-10 opacity-40" />
          <p class="text-sm">{{ emptyState ?? t('ai.emptyState') }}</p>
        </div>
      </template>

      <AiMessage
        v-for="message in chat.messages"
        :key="message.id"
        :from="getMessageFrom(message.role)"
      >
        <template v-for="(part, i) in message.parts" :key="`${message.id}-${part.type}-${i}`">
          <span v-if="part.type === 'text' && message.role === 'user'">{{ part.text }}</span>
          <!-- renderMarkdown pasa el HTML de marked por DOMPurify antes de pintarlo -->
          <!-- eslint-disable-next-line vue/no-v-html -->
          <span v-else-if="part.type === 'text'" v-html="renderMarkdown(part.text)" />
        </template>
      </AiMessage>

      <AiMessage v-if="isStreaming && !lastMessageIsAssistant" from="assistant">
        <span class="inline-flex gap-1">
          <span
            class="size-1.5 rounded-full bg-(--ui-text-muted) animate-bounce motion-reduce:animate-none"
            style="animation-delay: 0ms"
          />
          <span
            class="size-1.5 rounded-full bg-(--ui-text-muted) animate-bounce motion-reduce:animate-none"
            style="animation-delay: 150ms"
          />
          <span
            class="size-1.5 rounded-full bg-(--ui-text-muted) animate-bounce motion-reduce:animate-none"
            style="animation-delay: 300ms"
          />
        </span>
      </AiMessage>
    </AiConversation>

    <AiPromptInput
      v-model="input"
      :placeholder="placeholder ?? t('ai.placeholder')"
      :disabled="disabled"
      :loading="isStreaming"
      @submit="onSubmit"
    />
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    endpoint: string
    placeholder?: string
    emptyState?: string
    disabled?: boolean
    body?: Record<string, unknown> | (() => Record<string, unknown>)
  }>(),
  {
    placeholder: undefined,
    emptyState: undefined,
    disabled: false,
    body: undefined
  }
)

const { t } = useI18n()

const { chat, send, renderMarkdown, scrollContainer, isStreaming, lastMessageIsAssistant } =
  useAiChat({ endpoint: props.endpoint, body: props.body })

const getMessageFrom = (role: string): 'user' | 'assistant' => role as 'user' | 'assistant'

const input = ref('')

function onSubmit() {
  const text = input.value.trim()
  if (!text || isStreaming.value || props.disabled) return
  send(text)
  input.value = ''
}
</script>
