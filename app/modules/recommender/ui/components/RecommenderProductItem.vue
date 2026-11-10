<template>
  <li>
    <label
      class="border-default hover:bg-elevated/50 flex cursor-pointer items-start gap-3 rounded-md border p-3"
    >
      <UCheckbox
        :model-value="selected"
        class="mt-0.5"
        :aria-label="item.product.description"
        @update:model-value="emit('toggle', item.product.id)"
      />
      <span class="flex min-w-0 flex-col gap-1">
        <span class="font-medium">{{ item.product.description }}</span>
        <span v-if="item.product.format" class="text-muted text-sm">{{ item.product.format }}</span>
        <!-- Texto del modelo: siempre con interpolación, nunca con v-html -->
        <span v-if="item.dishes.length" class="text-toned text-sm">
          {{ dishesLabel }}
        </span>
        <span v-else-if="item.reason" class="text-toned text-sm">{{ item.reason }}</span>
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

const dishesLabel = computed(() => {
  const shown = props.item.dishes.slice(0, MAX_DISHES_SHOWN).join(', ')
  const hidden = props.item.dishes.length - MAX_DISHES_SHOWN
  return hidden > 0
    ? t('recommender.result.forDishesMore', { dishes: shown, n: hidden })
    : t('recommender.result.forDishes', { dishes: shown })
})
</script>
