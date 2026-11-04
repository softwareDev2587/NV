<template>
  <UModal
    :open="!!blob"
    :title="t('budgets.export.previewTitle')"
    :ui="{ content: 'sm:max-w-5xl', body: 'p-0 sm:p-0' }"
    @update:open="(open) => !open && close()"
  >
    <template #body>
      <iframe
        v-if="url"
        :src="url"
        :title="t('budgets.export.previewTitle')"
        class="block h-[75vh] w-full border-0"
      />
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton color="neutral" variant="ghost" @click="close">
          {{ t('budgets.export.close') }}
        </UButton>
        <UButton icon="i-lucide-download" :loading="downloading" @click="emit('download')">
          {{ t('budgets.export.download') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
// El modal está abierto mientras haya un PDF que previsualizar; al cerrarlo se vacía el blob.
const blob = defineModel<Blob | null>('blob', { required: true })

defineProps<{
  downloading: boolean
}>()

const emit = defineEmits<{
  download: []
}>()

const { t } = useI18n()

const url = ref<string | null>(null)

// Cada blob tiene su URL; se libera al cambiar de blob, al cerrar y al desmontar.
watch(
  blob,
  (value, _, onCleanup) => {
    if (!value) {
      url.value = null
      return
    }
    const objectUrl = URL.createObjectURL(value)
    url.value = objectUrl
    onCleanup(() => URL.revokeObjectURL(objectUrl))
  },
  { immediate: true }
)

const close = () => {
  blob.value = null
}
</script>
