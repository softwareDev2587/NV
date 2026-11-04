<template>
  <UInput
    :model-value="draft"
    type="number"
    :min="min"
    :max="max"
    :step="step"
    @update:model-value="onInput"
    @blur="resetDraft"
  />
</template>

<script setup lang="ts">
// Input numérico que solo emite valores no vacíos. Si el valor no se acepta, al salir
// del campo vuelve a mostrar el último valor válido (el `modelValue` actual).
const props = withDefaults(
  defineProps<{
    modelValue: number
    min?: number
    max?: number
    step?: number | 'any'
  }>(),
  {
    min: 0,
    max: undefined,
    step: 'any'
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: number): void
}>()

const draft = ref(String(props.modelValue))

watch(
  () => props.modelValue,
  (value) => {
    if (Number(draft.value) !== value) draft.value = String(value)
  }
)

const onInput = (value: string | number) => {
  draft.value = String(value)
  if (draft.value.trim() !== '') emit('update:modelValue', Number(draft.value))
}

const resetDraft = () => {
  draft.value = String(props.modelValue)
}
</script>
