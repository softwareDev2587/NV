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

    <div
      v-if="contextSummary"
      class="border-default flex flex-col items-start gap-1 border-t pt-3 text-sm sm:flex-row sm:items-center sm:gap-3"
    >
      <p class="text-default min-w-0 text-pretty sm:flex-1">
        <span class="text-muted">{{ t('recommender.result.context') }}</span>
        {{ contextSummary }}
      </p>
      <UButton
        size="sm"
        color="primary"
        variant="link"
        icon="i-lucide-pencil"
        class="shrink-0 px-0"
        :label="t('recommender.result.editContext')"
        @click="emit('edit-context')"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  answeredQuestions,
  groupDishesBySection,
  type Recommendation,
  type RecommenderContext
} from '../../domain'

interface Props {
  recommendation: Recommendation
  context: RecommenderContext
}

const props = defineProps<Props>()
const emit = defineEmits<{ 'edit-context': [] }>()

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

// Prioridades, tipo de producto y producto objetivo; si solo hay otras respuestas, cuántas hay
const contextSummary = computed(() => {
  const answered = answeredQuestions(props.context)
  if (!answered) return ''
  const { priorities, productState, target } = props.context
  const parts = [
    ...priorities.map((priority) => t(`recommender.questionnaire.priorities.options.${priority}`)),
    productState ? t(`recommender.questionnaire.productState.options.${productState}`) : '',
    target.product.trim()
  ].filter(Boolean)
  return parts.length
    ? parts.join(' · ')
    : t('recommender.questionnaire.answeredCount', { n: answered })
})
</script>
