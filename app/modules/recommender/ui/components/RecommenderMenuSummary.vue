<template>
  <section
    class="border-default bg-elevated/40 flex flex-col gap-3 rounded-lg border p-4 sm:p-5"
    :aria-label="t('recommender.result.analysis')"
  >
    <h2 class="text-highlighted flex items-start gap-2 text-lg font-semibold text-balance">
      <UIcon
        name="i-lucide-scan-text"
        class="text-primary mt-1 size-5 shrink-0"
        aria-hidden="true"
      />
      {{ recommendation.cuisine || t('recommender.result.noCuisine') }}
    </h2>

    <!-- Texto del modelo: siempre con interpolación, nunca con v-html -->
    <p v-if="recommendation.summary" class="text-default max-w-prose text-sm/6 text-pretty">
      {{ recommendation.summary }}
    </p>

    <ul v-if="recommendation.tags.length" class="flex flex-wrap gap-1.5">
      <li v-for="(tag, index) in recommendation.tags" :key="`${index}-${tag}`">
        <UBadge color="neutral" variant="soft" :label="tag" />
      </li>
    </ul>

    <p class="text-muted text-sm tabular-nums">{{ stats }}</p>
  </section>
</template>

<script setup lang="ts">
import { groupDishesBySection, type Recommendation } from '../../domain'

interface Props {
  recommendation: Recommendation
}

const props = defineProps<Props>()

const { t } = useI18n()

const stats = computed(() => {
  const dishes = props.recommendation.dishes.length
  const sections = groupDishesBySection(props.recommendation.dishes).length
  const products = props.recommendation.items.length
  return [
    t('recommender.result.stats.dishes', { n: dishes }, dishes),
    t('recommender.result.stats.sections', { n: sections }, sections),
    t('recommender.result.stats.products', { n: products }, products)
  ].join(' · ')
})
</script>
