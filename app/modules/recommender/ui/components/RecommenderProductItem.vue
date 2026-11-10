<template>
  <li>
    <!-- Toda la tarjeta es zona de clic -->
    <label
      class="flex h-full cursor-pointer items-start gap-2.5 rounded-md border p-2.5 transition-colors duration-150"
      :class="
        selected
          ? 'border-primary/60 bg-primary/5 hover:bg-primary/10 dark:bg-primary/10 dark:hover:bg-primary/15'
          : 'border-default hover:bg-elevated/50'
      "
    >
      <UCheckbox
        :model-value="selected"
        class="mt-0.5"
        :aria-label="item.product.description"
        @update:model-value="emit('toggle', item.product.id)"
      />
      <span class="flex min-w-0 flex-1 flex-col gap-1">
        <span class="text-highlighted line-clamp-2 text-sm font-medium">
          {{ item.product.description }}
        </span>
        <span v-if="item.product.format" class="text-muted text-xs">{{ item.product.format }}</span>
        <!-- Texto del modelo: siempre con interpolación, nunca con v-html -->
        <span v-if="item.dishes.length" class="mt-0.5 flex flex-wrap items-center gap-1">
          <span class="text-muted text-xs">{{ t('recommender.result.forDishes') }}</span>
          <span
            v-for="(dish, index) in shownDishes"
            :key="`${index}-${dish}`"
            class="bg-elevated text-toned max-w-full truncate rounded px-1.5 py-0.5 text-xs"
          >
            {{ dish }}
          </span>
          <span v-if="hiddenDishes > 0" class="text-muted text-xs">
            <span aria-hidden="true">{{
              t('recommender.result.moreDishes', { n: hiddenDishes })
            }}</span>
            <span class="sr-only">{{
              t('recommender.result.moreDishesLabel', { n: hiddenDishes })
            }}</span>
          </span>
        </span>
        <span v-else-if="item.reason" class="text-toned line-clamp-2 text-xs">{{
          item.reason
        }}</span>
      </span>
    </label>
  </li>
</template>

<script setup lang="ts">
import type { RecommendationItem } from '../../domain'

interface Props {
  item: RecommendationItem
  selected: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{ toggle: [productId: string] }>()

const { t } = useI18n()

const MAX_DISHES_SHOWN = 3

const shownDishes = computed(() => props.item.dishes.slice(0, MAX_DISHES_SHOWN))
const hiddenDishes = computed(() => props.item.dishes.length - shownDishes.value.length)
</script>
