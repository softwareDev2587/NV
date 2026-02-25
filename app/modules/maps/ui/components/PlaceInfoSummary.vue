<template>
  <section class="space-y-4">
    <h3 class="text-lg font-semibold text-gray-900 dark:text-white">
      {{ t('mapsPage.details.title') }}
    </h3>

    <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <!-- Address Card -->
      <component
        :is="googleMapsUri ? 'a' : 'div'"
        :href="googleMapsUri || undefined"
        :target="googleMapsUri ? '_blank' : undefined"
        :rel="googleMapsUri ? 'noopener noreferrer' : undefined"
        class="no-underline"
      >
        <UCard
          class="group relative h-full overflow-hidden transition-all duration-300 hover:ring-2 hover:ring-primary-500/50 dark:hover:ring-primary-400/50"
          :class="[
            googleMapsUri ? 'cursor-pointer hover:-translate-y-1 hover:shadow-lg' : '',
            'bg-white dark:bg-gray-900 ring-1 ring-gray-200 dark:ring-gray-800'
          ]"
          :ui="{ body: 'h-full flex items-center' }"
        >
          <div class="flex w-full items-center gap-4 p-1">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 transition-colors group-hover:bg-primary-100 dark:bg-primary-950/50 dark:text-primary-400 dark:group-hover:bg-primary-900/50"
            >
              <UIcon name="i-heroicons-map-pin" class="h-5 w-5" />
            </div>
            <div class="min-w-0 flex-1 space-y-1">
              <p
                class="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400"
              >
                {{ t('mapsPage.details.address') }}
              </p>
              <p
                class="line-clamp-2 text-sm font-medium text-gray-900 transition-colors group-hover:text-primary-600 dark:text-white dark:group-hover:text-primary-400"
              >
                {{ address || t('mapsPage.details.notAvailable') }}
              </p>
            </div>
          </div>
        </UCard>
      </component>

      <!-- Phone Card -->
      <UCard
        :as="phone ? 'a' : 'div'"
        :href="phone ? phoneHref : undefined"
        class="group relative h-full overflow-hidden transition-all duration-300 hover:ring-2 hover:ring-emerald-500/50 dark:hover:ring-emerald-400/50"
        :class="[
          phone ? 'cursor-pointer hover:-translate-y-1 hover:shadow-lg' : '',
          'bg-white dark:bg-gray-900 ring-1 ring-gray-200 dark:ring-gray-800'
        ]"
        :ui="{ body: 'h-full flex items-center' }"
      >
        <div class="flex w-full items-center gap-4 p-1">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-colors group-hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400 dark:group-hover:bg-emerald-900/50"
          >
            <UIcon name="i-heroicons-phone" class="h-5 w-5" />
          </div>
          <div class="min-w-0 flex-1 space-y-1">
            <p
              class="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400"
            >
              {{ t('mapsPage.details.phone') }}
            </p>
            <p
              class="text-sm font-medium text-gray-900 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400"
            >
              <span v-if="phone">{{ phone }}</span>
              <span v-else class="text-gray-400 dark:text-gray-500">
                {{ t('mapsPage.details.notAvailable') }}
              </span>
            </p>
          </div>
        </div>
      </UCard>

      <!-- Rating Card -->
      <UCard
        class="group relative h-full overflow-hidden transition-all duration-300 hover:ring-1 hover:ring-amber-500/50 dark:hover:ring-amber-400/50 hover:shadow-md"
        :class="'bg-white dark:bg-gray-900 ring-1 ring-gray-200 dark:ring-gray-800'"
        :ui="{ body: 'h-full flex items-center' }"
      >
        <div class="flex w-full items-center gap-4 p-1">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition-colors group-hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-400 dark:group-hover:bg-amber-900/50"
          >
            <UIcon name="i-heroicons-star-20-solid" class="h-5 w-5" />
          </div>
          <div class="min-w-0 flex-1 space-y-1">
            <p
              class="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400"
            >
              {{ t('mapsPage.details.rating') }}
            </p>
            <div class="flex items-end gap-1.5">
              <span class="text-xl font-bold text-gray-900 dark:text-white">
                {{ formatRating(rating) }}
              </span>
              <span class="mb-1 text-xs font-medium text-gray-500 dark:text-gray-400">/ 5</span>
            </div>
          </div>
        </div>
      </UCard>

      <!-- Price Card -->
      <UCard
        class="group relative h-full overflow-hidden transition-all duration-300 hover:ring-1 hover:ring-slate-500/50 dark:hover:ring-slate-400/50 hover:shadow-md"
        :class="'bg-white dark:bg-gray-900 ring-1 ring-gray-200 dark:ring-gray-800'"
        :ui="{ body: 'h-full flex items-center' }"
      >
        <div class="flex w-full items-center gap-4 p-1">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors group-hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-slate-700"
          >
            <UIcon name="i-heroicons-currency-euro" class="h-5 w-5" />
          </div>
          <div class="min-w-0 flex-1 space-y-1">
            <p
              class="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400"
            >
              {{ t('mapsPage.details.price') }}
            </p>
            <div v-if="priceIndicator" class="text-lg font-bold text-gray-900 dark:text-white">
              {{ priceIndicator }}
            </div>
            <div v-else class="flex items-center gap-1.5 text-gray-400 dark:text-gray-500">
              <UIcon name="i-heroicons-minus-circle" class="h-4 w-4" />
              <span class="text-xs font-medium">{{ t('mapsPage.details.priceUnavailable') }}</span>
            </div>
          </div>
        </div>
      </UCard>
    </div>
  </section>
</template>

<script setup lang="ts">
const props = defineProps<{
  address?: string
  phone?: string
  rating?: number
  googleMapsUri?: string
  priceLevel?: string
}>()

const { t } = useI18n()

const phoneHref = computed(() => (props.phone ? `tel:${props.phone.replace(/\s+/g, '')}` : ''))

const formatRating = (value?: number) => {
  if (!Number.isFinite(value)) return '-'
  return value?.toFixed(1) ?? '-'
}

const priceIndicator = computed(() => {
  const value = props.priceLevel
  if (!value) return ''

  if (/^\$+$/.test(value)) return value

  const numeric = Number(value)
  if (Number.isFinite(numeric)) {
    return '$'.repeat(Math.min(Math.max(numeric, 1), 4))
  }

  const map: Record<string, string> = {
    PRICE_LEVEL_FREE: 'Free',
    PRICE_LEVEL_INEXPENSIVE: '$',
    PRICE_LEVEL_MODERATE: '$$',
    PRICE_LEVEL_EXPENSIVE: '$$$',
    PRICE_LEVEL_VERY_EXPENSIVE: '$$$$'
  }

  return map[value] || ''
})
</script>
