<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-ban" class="size-5 text-error" />
        <h3 class="text-lg font-semibold">
          {{ t('mapsPage.blacklist.detail.title') }}
        </h3>
      </div>
    </template>
    <div class="flex flex-col items-start gap-3">
      <p class="text-sm text-gray-500">
        {{
          isBlacklisted
            ? t('mapsPage.blacklist.detail.descriptionBlacklisted')
            : t('mapsPage.blacklist.detail.description')
        }}
      </p>
      <UButton
        v-if="isBlacklisted"
        :loading="loading"
        color="neutral"
        variant="soft"
        size="sm"
        icon="i-lucide-undo-2"
        @click="handleRemove"
      >
        {{ t('mapsPage.blacklist.detail.removeButton') }}
      </UButton>
      <UButton
        v-else
        :loading="loading"
        color="error"
        variant="soft"
        size="sm"
        icon="i-lucide-ban"
        @click="showConfirm = true"
      >
        {{ t('mapsPage.blacklist.detail.addButton') }}
      </UButton>
    </div>

    <UModal v-model:open="showConfirm" :title="t('mapsPage.blacklist.detail.confirmTitle')">
      <template #body>
        <p class="text-sm text-gray-500">
          {{ t('mapsPage.blacklist.detail.confirmDescription') }}
        </p>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="showConfirm = false">
            {{ t('mapsPage.blacklist.detail.cancelButton') }}
          </UButton>
          <UButton :loading="loading" color="error" @click="handleAdd">
            {{ t('mapsPage.blacklist.detail.confirmButton') }}
          </UButton>
        </div>
      </template>
    </UModal>
  </UCard>
</template>

<script setup lang="ts">
const props = defineProps<{
  placeId?: string
  // El lugar se abrió desde la lista negra (`?from=blacklist`)
  blacklisted: boolean
}>()

const { t } = useI18n()
const router = useRouter()
const toast = useToast()
const { addToBlacklist, removeFromBlacklist, loading } = useBlacklist()

const isBlacklisted = ref(props.blacklisted)
const showConfirm = ref(false)

const handleAdd = async () => {
  if (!props.placeId) return
  const success = await addToBlacklist(props.placeId)
  showConfirm.value = false
  if (success) {
    toast.add({
      title: t('mapsPage.blacklist.detail.addSuccess'),
      color: 'success'
    })
    router.back()
  }
}

const handleRemove = async () => {
  if (!props.placeId) return
  const success = await removeFromBlacklist(props.placeId)
  if (success) {
    isBlacklisted.value = false
    toast.add({
      title: t('mapsPage.blacklist.detail.removeSuccess'),
      color: 'success'
    })
  }
}
</script>
