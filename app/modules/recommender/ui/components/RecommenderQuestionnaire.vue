<template>
  <section class="flex flex-col gap-4" aria-labelledby="recommender-questionnaire-title">
    <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div class="min-w-0">
        <h2 id="recommender-questionnaire-title" class="font-semibold">
          {{ t('recommender.questionnaire.title') }}
        </h2>
        <p class="text-muted text-sm">{{ t('recommender.questionnaire.hint') }}</p>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-muted text-sm tabular-nums" aria-live="polite">
          {{ t('recommender.questionnaire.answeredCount', { n: answeredCount }) }}
        </span>
        <UButton
          size="sm"
          color="neutral"
          variant="outline"
          icon="i-lucide-eraser"
          :label="t('recommender.questionnaire.clear')"
          :disabled="answeredCount === 0"
          @click="clear"
        />
      </div>
    </div>

    <!-- Se remonta al borrar: los radios no vuelven a vacío con undefined -->
    <UAccordion
      :key="resetCount"
      type="multiple"
      :default-value="['production']"
      :items="items"
      :ui="{ item: 'border-default', label: 'text-pretty', body: 'pb-4' }"
    >
      <template #trailing="{ item }">
        <UBadge
          v-if="answers[item.value as RecommenderQuestion]"
          color="primary"
          variant="soft"
          size="sm"
          icon="i-lucide-check"
          :label="t('recommender.questionnaire.answered')"
        />
        <UIcon
          name="i-lucide-chevron-down"
          class="text-dimmed size-5 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180"
          aria-hidden="true"
        />
      </template>

      <template #production-body>
        <div class="flex flex-col gap-3">
          <UCheckboxGroup v-model="context.production.styles" :items="productionItems" />
          <UFormField
            v-if="context.production.styles.includes('dependsOnDish')"
            :label="t('recommender.questionnaire.production.dependsOnDishDetail')"
          >
            <UTextarea
              v-model="context.production.dependsOnDishDetail"
              class="w-full"
              :rows="2"
              autoresize
              :maxlength="RECOMMENDER_CONTEXT_TEXT_MAX.dependsOnDishDetail"
            />
          </UFormField>
        </div>
      </template>

      <template #priorities-body>
        <div class="flex flex-col gap-2">
          <p class="text-muted text-sm">{{ t('recommender.questionnaire.priorities.hint') }}</p>
          <UCheckboxGroup v-model="context.priorities" :items="priorityItems" />
        </div>
      </template>

      <template #service-body>
        <div class="flex flex-col gap-4">
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <UFormField :label="t('recommender.questionnaire.service.regularCovers')">
              <UInputNumber
                v-model="context.service.regularCovers"
                class="w-full"
                :min="0"
                :max="RECOMMENDER_MAX_COVERS"
                :step="1"
                :format-options="{ maximumFractionDigits: 0, useGrouping: false }"
              />
            </UFormField>
            <UFormField :label="t('recommender.questionnaire.service.peakCovers')">
              <UInputNumber
                v-model="context.service.peakCovers"
                class="w-full"
                :min="0"
                :max="RECOMMENDER_MAX_COVERS"
                :step="1"
                :format-options="{ maximumFractionDigits: 0, useGrouping: false }"
              />
            </UFormField>
          </div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <URadioGroup
              :model-value="context.service.demand ?? undefined"
              :legend="t('recommender.questionnaire.service.demand')"
              :items="demandItems"
              @update:model-value="context.service.demand = $event"
            />
            <URadioGroup
              :model-value="context.service.preparation ?? undefined"
              :legend="t('recommender.questionnaire.service.preparation')"
              :items="preparationItems"
              @update:model-value="context.service.preparation = $event"
            />
          </div>
          <UFormField :label="t('recommender.questionnaire.service.bestSellers')">
            <UTextarea
              v-model="context.service.bestSellers"
              class="w-full"
              :rows="2"
              autoresize
              :maxlength="RECOMMENDER_CONTEXT_TEXT_MAX.bestSellers"
            />
          </UFormField>
        </div>
      </template>

      <template #storage-body>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <URadioGroup
            :model-value="context.storage.freezer ?? undefined"
            :legend="t('recommender.questionnaire.storage.freezer')"
            :items="freezerItems"
            @update:model-value="context.storage.freezer = $event"
          />
          <URadioGroup
            :model-value="context.storage.fridge ?? undefined"
            :legend="t('recommender.questionnaire.storage.fridge')"
            :items="fridgeItems"
            @update:model-value="context.storage.fridge = $event"
          />
          <UCheckboxGroup
            v-model="context.storage.equipment"
            :legend="t('recommender.questionnaire.storage.equipment')"
            :items="equipmentItems"
          />
        </div>
      </template>

      <template #target-body>
        <div class="flex flex-col gap-3">
          <UFormField
            v-for="field in targetFields"
            :key="field.key"
            :label="t(`recommender.questionnaire.target.${field.key}`)"
          >
            <UInput
              v-model="context.target[field.key]"
              class="w-full"
              :placeholder="field.placeholder"
              :maxlength="RECOMMENDER_CONTEXT_TEXT_MAX[field.key]"
            />
          </UFormField>
        </div>
      </template>

      <template #productState-body>
        <URadioGroup
          :model-value="context.productState ?? undefined"
          orientation="horizontal"
          :items="productStateItems"
          @update:model-value="context.productState = $event"
        />
      </template>
    </UAccordion>
  </section>
</template>

<script setup lang="ts">
import type { AccordionItem } from '@nuxt/ui'
import {
  DEMAND_TYPES,
  emptyRecommenderContext,
  FREEZER_CAPACITIES,
  FRIDGE_CAPACITIES,
  IMPROVEMENT_PRIORITIES,
  KITCHEN_EQUIPMENT,
  PREPARATION_TYPES,
  PRODUCT_STATES,
  PRODUCTION_STYLES,
  questionAnswers,
  RECOMMENDER_CONTEXT_TEXT_MAX,
  RECOMMENDER_MAX_COVERS,
  RECOMMENDER_MAX_PRIORITIES,
  RECOMMENDER_QUESTIONS,
  type RecommenderContext,
  type RecommenderQuestion
} from '../../domain'

const context = defineModel<RecommenderContext>({ required: true })

const { t } = useI18n()

// Radios sin respuesta: el modelo usa null y URadioGroup, undefined
const resetCount = ref(0)
const clear = () => {
  context.value = emptyRecommenderContext()
  resetCount.value++
}

const answers = computed(() => questionAnswers(context.value))
const answeredCount = computed(() => Object.values(answers.value).filter(Boolean).length)

const items = computed<AccordionItem[]>(() =>
  RECOMMENDER_QUESTIONS.map((question, index) => ({
    value: question,
    slot: question,
    label: `${index + 1}. ${t(`recommender.questionnaire.${question}.title`)}`
  }))
)

const options = <T extends string>(values: readonly T[], path: string) =>
  values.map((value) => ({ value, label: t(`recommender.questionnaire.${path}.${value}`) }))

const productionItems = computed(() => options(PRODUCTION_STYLES, 'production.styles'))
// Con dos prioridades marcadas, el resto se desactiva
const priorityItems = computed(() =>
  options(IMPROVEMENT_PRIORITIES, 'priorities.options').map((item) => ({
    ...item,
    disabled:
      context.value.priorities.length >= RECOMMENDER_MAX_PRIORITIES &&
      !context.value.priorities.includes(item.value)
  }))
)
const demandItems = computed(() => options(DEMAND_TYPES, 'service.demandOptions'))
const preparationItems = computed(() => options(PREPARATION_TYPES, 'service.preparationOptions'))
const freezerItems = computed(() => options(FREEZER_CAPACITIES, 'storage.freezerOptions'))
const fridgeItems = computed(() => options(FRIDGE_CAPACITIES, 'storage.fridgeOptions'))
const equipmentItems = computed(() => options(KITCHEN_EQUIPMENT, 'storage.equipmentOptions'))
const productStateItems = computed(() => options(PRODUCT_STATES, 'productState.options'))

type TargetKey = keyof RecommenderContext['target']

const targetFields = computed<{ key: TargetKey; placeholder?: string }[]>(() => [
  { key: 'product' },
  { key: 'current' },
  { key: 'issue', placeholder: t('recommender.questionnaire.target.issuePlaceholder') },
  {
    key: 'desiredPrice',
    placeholder: t('recommender.questionnaire.target.desiredPricePlaceholder')
  },
  {
    key: 'requirements',
    placeholder: t('recommender.questionnaire.target.requirementsPlaceholder')
  }
])
</script>
