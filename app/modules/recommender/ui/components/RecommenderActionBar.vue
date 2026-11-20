<template>
  <div class="border-default bg-default sticky bottom-0 z-10 border-t px-4 py-3 sm:px-6">
    <div class="mx-auto flex w-full max-w-3xl flex-col gap-2 sm:flex-row">
      <template v-if="status === 'done'">
        <UButton
          class="sm:flex-1"
          block
          size="xl"
          icon="i-lucide-file-text"
          :label="t('recommender.actions.createBudget', { n: selectedCount })"
          :disabled="selectedCount === 0"
          @click="emit('create-budget')"
        />
        <UButton
          block
          size="xl"
          color="neutral"
          variant="outline"
          icon="i-lucide-rotate-ccw"
          :label="t('recommender.actions.newMenu')"
          @click="emit('reset')"
        />
      </template>
      <UButton
        v-else-if="status === 'error'"
        block
        size="xl"
        icon="i-lucide-refresh-cw"
        :label="t('recommender.actions.retry')"
        @click="emit('retry')"
      />
      <UButton
        v-else-if="analyzing"
        block
        size="xl"
        color="neutral"
        variant="outline"
        icon="i-lucide-x"
        :label="t('recommender.actions.cancel')"
        @click="emit('cancel')"
      />
      <template v-else-if="status === 'questionnaire'">
        <UButton
          class="sm:flex-1"
          block
          size="xl"
          icon="i-lucide-sparkles"
          :label="t('recommender.actions.analyze')"
          @click="emit('analyze')"
        />
        <UButton
          block
          size="xl"
          color="neutral"
          variant="outline"
          icon="i-lucide-arrow-left"
          :label="t('recommender.actions.backToPhotos')"
          @click="emit('back-to-photos')"
        />
      </template>
      <UButton
        v-else
        block
        size="xl"
        trailing-icon="i-lucide-arrow-right"
        :label="t('recommender.actions.continue')"
        :disabled="!hasPhotos"
        @click="emit('continue')"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { RecommenderStatus } from '../composables/useMenuRecommender'

interface Props {
  status: RecommenderStatus
  hasPhotos: boolean
  analyzing: boolean
  selectedCount: number
}

defineProps<Props>()
const emit = defineEmits<{
  continue: []
  'back-to-photos': []
  analyze: []
  cancel: []
  retry: []
  reset: []
  'create-budget': []
}>()

const { t } = useI18n()
</script>
