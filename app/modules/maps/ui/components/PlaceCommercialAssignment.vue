<template>
  <UCard>
    <template #header>
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <UIcon name="i-heroicons-user-circle" class="size-5 text-primary" />
          <h3 class="text-lg font-semibold">{{ t('mapsPage.commercial.title') }}</h3>
        </div>

        <!-- Admin: add commercial button when none assigned -->
        <UButton
          v-if="isAdmin && !commercial"
          :loading="loading"
          color="primary"
          variant="soft"
          size="sm"
          icon="i-heroicons-user-plus"
          @click="$emit('openModal')"
        >
          {{ t('mapsPage.commercial.addCommercial') }}
        </UButton>
      </div>
    </template>

    <!-- Assigned commercial info -->
    <div
      v-if="commercial"
      class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
    >
      <div class="flex items-center gap-3">
        <UAvatar :text="initials" size="sm" />
        <div>
          <p class="font-medium text-sm">{{ commercial.name }}</p>
          <p class="text-xs text-gray-500">{{ commercial.email }}</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <!-- Admin: change + unassign -->
        <template v-if="isAdmin">
          <UButton
            :loading="loading"
            color="neutral"
            variant="soft"
            size="sm"
            icon="i-heroicons-arrows-right-left"
            @click="$emit('openModal')"
          >
            {{ t('mapsPage.commercial.change') }}
          </UButton>
          <UButton
            :loading="loading"
            color="error"
            variant="soft"
            size="sm"
            icon="i-heroicons-x-mark"
            @click="$emit('unassign')"
          >
            {{ t('mapsPage.commercial.unassign') }}
          </UButton>
        </template>

        <!-- Commercial: can only unassign themselves -->
        <UButton
          v-else-if="isOwnAssignment"
          :loading="loading"
          color="error"
          variant="soft"
          size="sm"
          icon="i-heroicons-x-mark"
          @click="$emit('unassign')"
        >
          {{ t('mapsPage.commercial.unassign') }}
        </UButton>
      </div>
    </div>

    <!-- No commercial assigned (non-admin view) -->
    <div v-else class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <p class="text-sm text-gray-500">{{ t('mapsPage.commercial.noAssignment') }}</p>

      <!-- Commercial: can assign themselves if free -->
      <UButton
        v-if="isCommercial"
        :loading="loading"
        color="primary"
        variant="soft"
        size="sm"
        icon="i-heroicons-user-plus"
        @click="$emit('assign')"
      >
        {{ t('mapsPage.commercial.assignMe') }}
      </UButton>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import type { PlaceCommercial } from '~/modules/maps/domain/PlaceDetail'

const props = defineProps<{
  commercial: PlaceCommercial | null
  loading: boolean
  isAdmin: boolean
  isCommercial: boolean
  currentUserId: string
}>()

defineEmits<{
  assign: []
  unassign: []
  openModal: []
}>()

const { t } = useI18n()

const isOwnAssignment = computed(() => props.commercial?.id === props.currentUserId)

const initials = computed(() => {
  if (!props.commercial?.name) return '?'
  return props.commercial.name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
})
</script>
