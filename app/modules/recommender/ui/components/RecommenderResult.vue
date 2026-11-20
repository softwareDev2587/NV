<template>
  <div class="flex flex-col gap-8">
    <RecommenderMenuSummary
      :recommendation="recommendation"
      :context="context"
      @edit-context="emit('edit-context')"
    />

    <RecommenderDishes :recommendation="recommendation" />

    <template v-for="block in blocks" :key="block.kind">
      <section
        v-if="block.items.length || block.kind === 'alternative'"
        class="flex flex-col gap-3"
        :aria-labelledby="`recommender-block-${block.kind}`"
      >
        <div class="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div class="min-w-0">
            <h3 :id="`recommender-block-${block.kind}`" class="font-semibold">{{ block.title }}</h3>
            <p class="text-muted text-sm">{{ block.hint }}</p>
          </div>
          <div v-if="block.items.length" class="flex items-center gap-2">
            <span class="text-muted text-sm tabular-nums" aria-live="polite">
              {{
                t('recommender.result.selectedCount', {
                  n: block.selected,
                  total: block.items.length
                })
              }}
            </span>
            <UButton
              size="sm"
              color="neutral"
              variant="outline"
              :label="
                block.allSelected
                  ? t('recommender.result.deselectAll')
                  : t('recommender.result.selectAll')
              "
              @click="
                block.allSelected
                  ? emit('deselect-all', block.kind)
                  : emit('select-all', block.kind)
              "
            />
          </div>
        </div>
        <p v-if="!block.items.length" class="text-muted text-sm">
          {{ t('recommender.result.noAlternatives', { product: recommendation.alternativesFor }) }}
        </p>
        <ul v-else class="grid grid-cols-1 gap-2 md:grid-cols-2">
          <RecommenderProductItem
            v-for="item in block.items"
            :key="item.product.id"
            :item="item"
            :selected="selectedIds.has(item.product.id)"
            @toggle="emit('toggle', $event)"
          />
        </ul>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { Recommendation, RecommendationKind, RecommenderContext } from '../../domain'

interface Props {
  recommendation: Recommendation
  selectedIds: Set<string>
  context: RecommenderContext
}

const props = defineProps<Props>()
const emit = defineEmits<{
  toggle: [productId: string]
  'select-all': [kind: RecommendationKind]
  'deselect-all': [kind: RecommendationKind]
  'edit-context': []
}>()

const { t } = useI18n()

// Las alternativas solo existen si se indicó un producto objetivo (pregunta 5)
const blocks = computed(() =>
  (['alternative', 'direct', 'suggested'] as const)
    .filter((kind) => kind !== 'alternative' || props.recommendation.alternativesFor)
    .map((kind) => {
      const items = props.recommendation.items.filter((item) => item.kind === kind)
      const selected = items.filter((item) => props.selectedIds.has(item.product.id)).length
      return {
        kind,
        title: t(`recommender.result.${kind}`, { product: props.recommendation.alternativesFor }),
        hint: t(`recommender.result.${kind}Hint`),
        items,
        selected,
        allSelected: items.length > 0 && selected === items.length
      }
    })
)
</script>
