<template>
  <UCard>
    <template #header>
      <h3 class="text-lg font-semibold">
        {{ t('commercialPlaceDetail.registerInteraction') }}
      </h3>
    </template>

    <div class="space-y-4">
      <div class="grid grid-cols-3 gap-2 sm:gap-3">
        <button
          v-for="interactionType in interactionTypes"
          :key="interactionType.value"
          class="flex flex-col items-center gap-2 rounded-lg border p-3 sm:p-4 transition-all duration-300 cursor-pointer hover:shadow-md"
          :class="[
            selectedType === interactionType.value
              ? `${interactionType.selectedBorder} ${interactionType.selectedBg}`
              : 'border-(--ui-border)',
            interactionType.hoverBorder
          ]"
          @click="selectedType = interactionType.value"
        >
          <UIcon
            :name="interactionType.icon"
            class="text-xl"
            :class="interactionType.iconColor"
          />
          <span class="text-xs sm:text-sm font-medium">{{ interactionType.label }}</span>
        </button>
      </div>

      <UTextarea
        v-model="comment"
        :placeholder="t('commercialPlaceDetail.commentPlaceholder')"
        :rows="4"
        class="w-full"
      />

      <UButton
        block
        :loading="saving"
        :disabled="!canSubmit"
        color="primary"
        @click="handleSubmit"
      >
        {{ t('commercialPlaceDetail.saveInteraction') }}
      </UButton>
    </div>
  </UCard>
</template>

<script setup lang="ts">
defineProps<{
  saving: boolean
}>()

const emit = defineEmits<{
  submit: [payload: { type: string; comment: string }]
}>()

const { t } = useI18n()

const selectedType = ref<string>('')
const comment = ref('')

const interactionTypes = computed(() => [
  {
    value: 'VISIT',
    label: t('commercialPlaceDetail.interactionTypes.visit'),
    icon: 'i-heroicons-map-pin',
    iconColor: 'text-info',
    selectedBorder: 'border-info',
    selectedBg: 'bg-info/5',
    hoverBorder: 'hover:border-info'
  },
  {
    value: 'CALL',
    label: t('commercialPlaceDetail.interactionTypes.call'),
    icon: 'i-heroicons-phone',
    iconColor: 'text-success',
    selectedBorder: 'border-success',
    selectedBg: 'bg-success/5',
    hoverBorder: 'hover:border-success'
  },
  {
    value: 'MESSAGE',
    label: t('commercialPlaceDetail.interactionTypes.message'),
    icon: 'i-heroicons-chat-bubble-left',
    iconColor: 'text-warning',
    selectedBorder: 'border-warning',
    selectedBg: 'bg-warning/5',
    hoverBorder: 'hover:border-warning'
  }
])

const canSubmit = computed(() => selectedType.value && comment.value.trim())

const handleSubmit = () => {
  if (!canSubmit.value) return
  emit('submit', { type: selectedType.value, comment: comment.value.trim() })
  selectedType.value = ''
  comment.value = ''
}
</script>
