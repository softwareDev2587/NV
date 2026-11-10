<template>
  <div class="flex flex-col h-full" :class="$attrs.class">
    <AiConversation ref="conversationRef">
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
import { Chat } from '@ai-sdk/vue'
import { DefaultChatTransport } from 'ai'
import DOMPurify from 'dompurify'
import { marked } from 'marked'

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

const getMessageFrom = (role: string): 'user' | 'assistant' => role as 'user' | 'assistant'

marked.setOptions({ breaks: true, gfm: true })

// La respuesta del modelo puede llevar HTML inyectado desde una reseña: se sanea antes del v-html
function renderMarkdown(text: string): string {
  return DOMPurify.sanitize(marked.parse(text, { async: false }) as string)
}

const chat = new Chat({
  transport: new DefaultChatTransport({ api: props.endpoint, body: props.body })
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
