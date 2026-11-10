<template>
  <section class="flex flex-col gap-6">
    <header class="flex flex-col gap-1">
      <h2 class="font-semibold">
        {{
          t(
            'recommender.result.summary',
            {
              cuisine: recommendation.cuisine || t('recommender.result.noCuisine'),
              n: recommendation.dishes.length
            },
            recommendation.dishes.length
          )
        }}
      </h2>
    </header>

    <UCollapsible :default-open="false" class="flex flex-col gap-2">
      <UButton
        color="neutral"
        variant="outline"
        block
        trailing-icon="i-lucide-chevron-down"
        :label="t('recommender.result.dishes')"
      />
      <template #content>
        <div v-for="group in dishGroups" :key="group.section" class="flex flex-col gap-1 pt-2">
          <h3 class="text-sm font-semibold">{{ group.section }}</h3>
          <ul class="text-muted list-disc pl-5 text-sm">
            <li v-for="dish in group.dishes" :key="dish.name">{{ dish.name }}</li>
          </ul>
        </div>
      </template>
    </UCollapsible>

    <div v-for="block in blocks" :key="block.kind" class="flex flex-col gap-3">
      <div v-if="block.items.length">
        <h3 class="font-semibold">{{ block.title }}</h3>
        <p class="text-muted text-sm">{{ block.hint }}</p>
      </div>
      <ul v-if="block.items.length" class="flex flex-col gap-2">
        <RecommenderProductItem
          v-for="item in block.items"
          :key="item.product.id"
          :item="item"
          :selected="selectedIds.has(item.product.id)"
          @toggle="emit('toggle', $event)"
        />
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Recommendation } from '../../domain'

interface Props {
  recommendation: Recommendation
  selectedIds: Set<string>
}

const props = defineProps<Props>()
const emit = defineEmits<{ toggle: [productId: string] }>()

const { t } = useI18n()

const dishGroups = computed(() => {
  const groups = new Map<string, Recommendation['dishes']>()
  for (const dish of props.recommendation.dishes) {
    groups.set(dish.section, [...(groups.get(dish.section) ?? []), dish])
  }
  return [...groups].map(([section, dishes]) => ({ section, dishes }))
})

const blocks = computed(() => [
  {
    kind: 'direct',
    title: t('recommender.result.direct'),
    hint: t('recommender.result.directHint'),
    items: props.recommendation.items.filter((item) => item.kind === 'direct')
  },
  {
    kind: 'suggested',
    title: t('recommender.result.suggested'),
    hint: t('recommender.result.suggestedHint'),
    items: props.recommendation.items.filter((item) => item.kind === 'suggested')
  }
])
</script>
