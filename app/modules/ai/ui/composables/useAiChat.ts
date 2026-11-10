import { Chat } from '@ai-sdk/vue'
import { DefaultChatTransport } from 'ai'
import DOMPurify from 'dompurify'
import { marked } from 'marked'

type AiChatBody = Record<string, unknown> | (() => Record<string, unknown>)

marked.setOptions({ breaks: true, gfm: true })

// La respuesta del modelo puede llevar HTML inyectado desde una reseña: se sanea antes del v-html
const renderMarkdown = (text: string): string =>
  DOMPurify.sanitize(marked.parse(text, { async: false }) as string)

export const useAiChat = ({ endpoint, body }: { endpoint: string; body?: AiChatBody }) => {
  const chat = new Chat({
    transport: new DefaultChatTransport({ api: endpoint, body })
  })

  // Ref de plantilla de AiConversation, que sabe desplazarse y si se está cerca del final
  const scrollContainer = ref<{ scrollToBottom: () => void; isNearBottom: boolean } | null>(null)

  const isStreaming = computed(() => chat.status === 'streaming' || chat.status === 'submitted')

  const lastMessageIsAssistant = computed(() => {
    const msgs = chat.messages
    const last = msgs[msgs.length - 1]
    return last?.role === 'assistant'
  })

  const scrollAfterMessage = () => {
    nextTick(() => {
      scrollContainer.value?.scrollToBottom()
    })
  }

  const send = (text: string) => {
    chat.sendMessage({ text })
    scrollAfterMessage()
  }

  const scrollIfNearBottom = () => {
    if (scrollContainer.value?.isNearBottom) {
      scrollAfterMessage()
    }
  }

  watch(() => chat.messages.length, scrollIfNearBottom)
  watch(() => chat.messages[chat.messages.length - 1]?.parts, scrollIfNearBottom, { deep: true })

  return { chat, send, renderMarkdown, scrollContainer, isStreaming, lastMessageIsAssistant }
}
