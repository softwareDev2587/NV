<template>
  <form
    class="flex items-end gap-2 border-t border-(--ui-border) p-4 bg-(--ui-bg)"
    @submit.prevent="onSubmit"
  >
    <textarea
      ref="textareaRef"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      rows="1"
      class="flex-1 resize-none rounded-lg border border-(--ui-border) bg-(--ui-bg) px-3 py-2 text-sm text-(--ui-text) placeholder:text-(--ui-text-muted) focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50 max-h-32 overflow-y-auto"
      :aria-label="placeholder"
      @input="onInput"
      @keydown.enter.exact.prevent="onSubmit"
    />
    <UButton
      type="submit"
      :icon="loading ? 'i-lucide-loader' : 'i-lucide-send'"
      size="md"
      :disabled="!canSubmit"
      :aria-label="t('ai.send')"
      :class="{ 'animate-spin': loading }"
    />
  </form>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    disabled?: boolean
    loading?: boolean
  }>(),
  {
    placeholder: undefined,
    disabled: false,
    loading: false
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  submit: []
}>()

const { t } = useI18n()
const textareaRef = ref<HTMLTextAreaElement | null>(null)

const canSubmit = computed(
  () => props.modelValue.trim().length > 0 && !props.loading && !props.disabled
)

function onInput(event: Event) {
  const target = event.target as HTMLTextAreaElement
  emit('update:modelValue', target.value)
  autoResize(target)
}

function autoResize(el: HTMLTextAreaElement) {
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

function onSubmit() {
  if (!canSubmit.value) return
  emit('submit')
  nextTick(() => {
    if (textareaRef.value) {
      textareaRef.value.style.height = 'auto'
    }
  })
}
</script>
