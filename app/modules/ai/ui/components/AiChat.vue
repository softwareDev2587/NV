<template>
  <div class="flex flex-col" :class="$attrs.class">
    <AiConversation ref="conversationRef">
      <template v-if="chat.messages.length === 0">
        <div class="flex flex-col items-center justify-center h-full text-center text-(--ui-text-muted) gap-2 py-12">
          <UIcon name="i-lucide-message-square" class="size-10 opacity-40" />
          <p class="text-sm">{{ t('ai.emptyState') }}</p>
        </div>
      </template>

      <AiMessage
        v-for="message in chat.messages"
        :key="message.id"
        :from="message.role as 'user' | 'assistant'"
      >
        <template v-for="(part, i) in message.parts" :key="`${message.id}-${part.type}-${i}`">
          <span v-if="part.type === 'text'">{{ part.text }}</span>
        </template>
      </AiMessage>

      <AiMessage v-if="isStreaming && !lastMessageIsAssistant" from="assistant">
        <span class="inline-flex gap-1">
          <span class="size-1.5 rounded-full bg-(--ui-text-muted) animate-bounce" style="animation-delay: 0ms" />
          <span class="size-1.5 rounded-full bg-(--ui-text-muted) animate-bounce" style="animation-delay: 150ms" />
          <span class="size-1.5 rounded-full bg-(--ui-text-muted) animate-bounce" style="animation-delay: 300ms" />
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
import { Chat } from '@ai-sdk/vue'
import { DefaultChatTransport } from 'ai'

const props = withDefaults(
  defineProps<{
    endpoint?: string
    placeholder?: string
    disabled?: boolean
  }>(),
  {
    endpoint: '/api/ai/chat',
    placeholder: undefined,
    disabled: false
  }
)

const { t } = useI18n()

const chat = new Chat({
  transport: new DefaultChatTransport({ api: props.endpoint })
})
const input = ref('')

const conversationRef = ref<{ scrollToBottom: () => void; isNearBottom: boolean } | null>(null)

const isStreaming = computed(() => chat.status === 'streaming' || chat.status === 'submitted')

const lastMessageIsAssistant = computed(() => {
  const msgs = chat.messages
  const last = msgs[msgs.length - 1]
  return last?.role === 'assistant'
})

function onSubmit() {
  const text = input.value.trim()
  if (!text || isStreaming.value || props.disabled) return
  chat.sendMessage({ text })
  input.value = ''
  scrollAfterMessage()
}

function scrollAfterMessage() {
  nextTick(() => {
    conversationRef.value?.scrollToBottom()
  })
}

watch(
  () => chat.messages.length,
  () => {
    if (conversationRef.value?.isNearBottom) {
      scrollAfterMessage()
    }
  }
)

watch(
  () => chat.messages[chat.messages.length - 1]?.parts,
  () => {
    if (conversationRef.value?.isNearBottom) {
      scrollAfterMessage()
    }
  },
  { deep: true }
)
</script>
