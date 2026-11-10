<template>
  <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-1">
    <p class="text-muted flex items-baseline gap-1.5 text-sm" role="status">
      <span v-if="total > 0">{{ range }} {{ t('tablePagination.of') }}</span>
      <span class="text-highlighted text-base font-semibold tabular-nums">
        {{ formatNumber(total) }}
      </span>
      <span>{{ t('tablePagination.records', total) }}</span>
    </p>

    <div v-if="total > PAGE_SIZES[0]" class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <UPagination
        v-if="totalPages > 1"
        v-model:page="currentPage"
        :items-per-page="limit"
        :total="total"
        :sibling-count="1"
        show-edges
        variant="ghost"
        active-variant="outline"
      />

      <USelect
        :model-value="limit"
        :items="pageSizeOptions"
        value-key="value"
        class="w-36"
        :aria-label="t('tablePagination.pageSizeLabel')"
        @update:model-value="(value) => emit('update:limit', Number(value))"
      />

      <label v-if="totalPages > 1" class="text-muted flex items-center gap-2 text-sm">
        {{ t('tablePagination.goTo') }}
        <UInput
          v-model="pageInput"
          type="number"
          inputmode="numeric"
          min="1"
          :max="totalPages"
          step="1"
          class="w-20"
          :aria-label="t('tablePagination.goToPage')"
          @keydown.enter.prevent="goToPage"
          @blur="goToPage"
        />
        {{ t('tablePagination.pageSuffix') }}
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatNumber } from '~/modules/shared/utils/number'

const PAGE_SIZES = [10, 25, 50, 100] as const

const props = defineProps<{
  page: number
  limit: number
  total: number
}>()

const emit = defineEmits<{
  (e: 'update:page' | 'update:limit', value: number): void
}>()

const { t } = useI18n()

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.limit)))

const currentPage = computed({
  get: () => props.page,
  set: (value) => emit('update:page', value)
})

// Tramo visible: «11 - 20»
const range = computed(() => {
  const from = (props.page - 1) * props.limit + 1
  const to = Math.min(props.page * props.limit, props.total)
  return `${formatNumber(from)} - ${formatNumber(to)}`
})

// Si el servidor devuelve un límite fuera de la lista, se añade para que el select lo muestre
const pageSizeOptions = computed(() =>
  [...new Set([...PAGE_SIZES, props.limit])]
    .sort((a, b) => a - b)
    .map((size) => ({ label: t('tablePagination.pageSize', { n: size }), value: size }))
)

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
