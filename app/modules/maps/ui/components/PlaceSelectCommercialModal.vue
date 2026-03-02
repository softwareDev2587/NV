<template>
  <UModal v-model:open="isOpen" :title="t('mapsPage.commercial.modalTitle')">
    <template #body>
      <div class="space-y-4">
        <UInput
          v-model="search"
          :placeholder="t('mapsPage.commercial.searchPlaceholder')"
          icon="i-heroicons-magnifying-glass"
          class="w-full"
        />

        <div v-if="loading" class="flex justify-center py-8">
          <UIcon name="i-heroicons-arrow-path" class="size-6 animate-spin text-gray-400" />
        </div>

        <div v-else-if="filtered.length === 0" class="text-center py-8 text-sm text-gray-500">
          {{ t('mapsPage.commercial.noCommercials') }}
        </div>

        <ul v-else class="divide-y divide-gray-200 dark:divide-gray-700 max-h-80 overflow-y-auto">
          <li
            v-for="commercial in filtered"
            :key="commercial.id"
            class="flex items-center justify-between py-3 px-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-md cursor-pointer transition-colors"
            @click="onSelect(commercial)"
          >
            <div class="flex items-center gap-3">
              <UAvatar :text="getInitials(commercial.fullName)" size="sm" />
              <div>
                <p class="font-medium text-sm">{{ commercial.fullName }}</p>
                <p class="text-xs text-gray-500">{{ commercial.email }}</p>
              </div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="size-4 text-gray-400" />
          </li>
        </ul>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { CommercialListItem } from '~/modules/maps/domain/PlaceDetail'

const props = defineProps<{
  commercials: CommercialListItem[]
  loading: boolean
}>()

const isOpen = defineModel<boolean>({ required: true })

const emit = defineEmits<{
  select: [commercial: CommercialListItem]
}>()

const { t } = useI18n()
const search = ref('')

const filtered = computed(() => {
  if (!search.value) return props.commercials
  const q = search.value.toLowerCase()
  return props.commercials.filter(
    (c) => c.fullName.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
  )
})

const getInitials = (name: string) => {
  return name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

const onSelect = (commercial: CommercialListItem) => {
  emit('select', commercial)
  isOpen.value = false
}
</script>
