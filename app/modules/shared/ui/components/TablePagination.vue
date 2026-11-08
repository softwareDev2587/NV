<template>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <p class="text-muted text-sm" role="status">
      {{ t('tablePagination.total', { n: formatNumber(total) }, total) }}
    </p>

    <div v-if="totalPages > 1" class="flex flex-wrap items-center gap-4">
      <UPagination v-model:page="currentPage" :items-per-page="limit" :total="total" />

      <label class="text-muted flex items-center gap-2 text-sm">
        {{ t('tablePagination.goToPage') }}
        <UInput
          v-model="pageInput"
          type="number"
          inputmode="numeric"
          min="1"
          :max="totalPages"
          step="1"
          size="sm"
          class="w-20"
          :aria-label="t('tablePagination.goToPage')"
          @keydown.enter.prevent="goToPage"
          @blur="goToPage"
        />
        {{ t('tablePagination.goToPageOf', { total: totalPages }) }}
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatNumber } from '~/modules/shared/utils/number'

const props = defineProps<{
  page: number
  limit: number
  total: number
}>()

const emit = defineEmits<{
  (e: 'update:page', value: number): void
}>()

const { t } = useI18n()

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.limit)))

const currentPage = computed({
  get: () => props.page,
  set: (value) => emit('update:page', value)
})

const pageInput = ref('')

// Salta a la página escrita ajustándola al rango válido; un valor vacío o no numérico se descarta
const goToPage = () => {
  const raw = String(pageInput.value).trim()
  pageInput.value = ''
  const parsed = Math.trunc(Number(raw))
  if (!raw || !Number.isFinite(parsed)) return
  const target = Math.min(Math.max(parsed, 1), totalPages.value)
  if (target !== props.page) emit('update:page', target)
}
</script>
