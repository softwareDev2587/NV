<template>
  <section class="flex flex-col gap-4" aria-labelledby="recommender-dishes-title">
    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h3 id="recommender-dishes-title" class="font-semibold">
        {{ t('recommender.result.dishes') }}
      </h3>
      <p v-if="covered.size" class="text-muted flex items-center gap-1.5 text-xs">
        <span class="bg-primary size-1.5 rounded-full" aria-hidden="true" />
        {{ t('recommender.result.covered') }}
      </p>
    </div>

    <div v-for="(section, sectionIndex) in sections" :key="`${sectionIndex}-${section.name}`">
      <h4 class="text-toned mb-2 text-sm font-medium">
        {{ section.name }}
        <span class="text-muted font-normal tabular-nums">
          ·
          {{
            t(
              'recommender.result.sectionCount',
              { n: section.dishes.length },
              section.dishes.length
            )
          }}
        </span>
      </h4>
      <ul class="flex flex-wrap gap-1.5">
        <!-- En móvil, a partir de 6 platos se pliega la sección; desde md se ven todos -->
        <li
          v-for="(dish, dishIndex) in section.dishes"
          :key="`${sectionIndex}-${dishIndex}`"
          class="max-w-full"
          :class="{ 'hidden md:block': dishIndex >= MOBILE_VISIBLE && !expanded.has(sectionIndex) }"
        >
          <span
            class="inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 text-xs"
            :class="
              covered.has(dish.name)
                ? 'border-primary/30 bg-primary/5 text-highlighted'
                : 'border-default text-default'
            "
          >
            <span
              v-if="covered.has(dish.name)"
              class="bg-primary size-1.5 shrink-0 rounded-full"
              aria-hidden="true"
            />
            <span class="truncate">{{ dish.name }}</span>
            <span v-if="covered.has(dish.name)" class="sr-only">
              ({{ t('recommender.result.covered') }})
            </span>
          </span>
        </li>
        <li v-if="section.dishes.length > MOBILE_VISIBLE" class="md:hidden">
          <UButton
            size="xs"
            color="neutral"
            variant="ghost"
            :label="
              expanded.has(sectionIndex)
                ? t('recommender.result.showLess')
                : t('recommender.result.showMore', { n: section.dishes.length - MOBILE_VISIBLE })
            "
            :aria-expanded="expanded.has(sectionIndex)"
            @click="toggle(sectionIndex)"
          />
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { coveredDishes, groupDishesBySection, type Recommendation } from '../../domain'

interface Props {
  recommendation: Recommendation
}

const props = defineProps<Props>()

const { t } = useI18n()

const MOBILE_VISIBLE = 6

const sections = computed(() => groupDishesBySection(props.recommendation.dishes))
const covered = computed(() => coveredDishes(props.recommendation.items))

const expanded = ref<Set<number>>(new Set())
const toggle = (sectionIndex: number) => {
  const next = new Set(expanded.value)
  if (!next.delete(sectionIndex)) next.add(sectionIndex)
  expanded.value = next
}
</script>
