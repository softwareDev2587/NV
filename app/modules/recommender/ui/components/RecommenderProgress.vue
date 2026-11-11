<template>
  <section class="flex flex-col gap-6 py-4" :aria-label="t('recommender.progress.title')">
    <ol class="flex flex-col">
      <li
        v-for="(step, index) in steps"
        :key="step.key"
        class="relative flex gap-3 pb-5 last:pb-0"
        :aria-current="step.state === 'active' ? 'step' : undefined"
      >
        <!-- Línea que une los pasos -->
        <span
          v-if="index < steps.length - 1"
          aria-hidden="true"
          class="absolute top-7 bottom-1 left-3 w-px -translate-x-1/2"
          :class="step.state === 'done' ? 'bg-primary' : 'bg-(--ui-border)'"
        />
        <span class="relative flex size-6 shrink-0 items-center justify-center" aria-hidden="true">
          <UIcon
            v-if="step.state === 'done'"
            name="i-lucide-circle-check"
            class="text-primary size-6"
          />
          <UIcon
            v-else-if="step.state === 'active'"
            name="i-lucide-loader-circle"
            class="text-primary size-6 motion-safe:animate-spin"
          />
          <span v-else class="border-accented size-4 rounded-full border-2 border-dashed" />
        </span>
        <div class="flex min-w-0 flex-col gap-1 pt-0.5">
          <p
            class="text-sm"
            :class="{
              'text-highlighted font-semibold': step.state === 'active',
              'text-default': step.state === 'done',
              'text-muted': step.state === 'pending'
            }"
          >
            {{ step.label }}
            <span class="sr-only">({{ t(`recommender.progress.stepState.${step.state}`) }})</span>
          </p>
          <!-- Mensaje rotatorio: fuera de la región aria-live para no anunciar cada cambio -->
          <Transition name="progress-message" mode="out-in">
            <p v-if="step.state === 'active'" :key="message" class="text-muted text-sm">
              {{ message }}
            </p>
          </Transition>
        </div>
      </li>
    </ol>

    <p class="sr-only" aria-live="polite">{{ announcement }}</p>

    <div v-if="photos.length" class="flex flex-col gap-2">
      <p class="text-muted text-xs">{{ t('recommender.progress.pages') }}</p>
      <ul class="flex flex-wrap gap-2">
        <li
          v-for="photo in photos"
          :key="photo.id"
          class="border-default relative h-20 w-16 overflow-hidden rounded-md border"
        >
          <img :src="photo.previewUrl" alt="" class="size-full object-cover" />
          <span v-if="status === 'reading'" class="recommender-scan" aria-hidden="true" />
        </li>
      </ul>
    </div>

    <p v-if="slow" class="text-muted flex items-center gap-2 text-sm">
      <UIcon name="i-lucide-clock" class="size-4 shrink-0" aria-hidden="true" />
      {{ t('recommender.progress.slow') }}
    </p>
  </section>
</template>

<script setup lang="ts">
import type { RecommenderPhoto, RecommenderStatus } from '../composables/useMenuRecommender'

interface Props {
  status: Extract<RecommenderStatus, 'reading' | 'matching'>
  photos: RecommenderPhoto[]
}

const props = defineProps<Props>()

const { t, tm, rt } = useI18n()

const MESSAGE_INTERVAL_S = 3
// Los primeros segundos de `matching` se muestra «Revisar el catálogo» en curso
const CATALOG_STEP_S = 4
const SLOW_AFTER_S = 25

type StepState = 'pending' | 'active' | 'done'

// Segundos desde el inicio del análisis y desde el inicio de la fase actual
const totalSeconds = ref(0)
const phaseSeconds = ref(0)
let timer: ReturnType<typeof setInterval> | undefined

const stopTimer = () => {
  if (timer) clearInterval(timer)
  timer = undefined
}

// El intervalo se reinicia al cambiar de fase y se limpia al desmontar
watch(
  () => props.status,
  () => {
    stopTimer()
    phaseSeconds.value = 0
    timer = setInterval(() => {
      totalSeconds.value++
      phaseSeconds.value++
    }, 1000)
  },
  { immediate: true }
)

onBeforeUnmount(stopTimer)

const activeStep = computed(() => {
  if (props.status === 'reading') return 0
  return phaseSeconds.value < CATALOG_STEP_S ? 1 : 2
})

const steps = computed(() =>
  (['read', 'catalog', 'choose'] as const).map((key, index) => ({
    key,
    label: t(`recommender.progress.steps.${key}`),
    state: (index < activeStep.value
      ? 'done'
      : index === activeStep.value
        ? 'active'
        : 'pending') as StepState
  }))
)

// Rota cada ~3 s y se queda en el último, sin volver a empezar
const message = computed(() => {
  const messages = tm(`recommender.progress.messages.${props.status}`) as unknown as string[]
  const index = Math.min(Math.floor(phaseSeconds.value / MESSAGE_INTERVAL_S), messages.length - 1)
  return rt(messages[index]!)
})

const announcement = computed(() =>
  t('recommender.progress.announce', {
    n: activeStep.value + 1,
    step: steps.value[activeStep.value]!.label
  })
)

const slow = computed(() => totalSeconds.value >= SLOW_AFTER_S)
</script>

<style scoped>
.progress-message-enter-active,
.progress-message-leave-active {
  transition: opacity 200ms cubic-bezier(0.16, 1, 0.3, 1);
}

.progress-message-enter-from,
.progress-message-leave-to {
  opacity: 0;
}

/* Barrido de escaneo sobre las páginas mientras se lee la carta */
.recommender-scan {
  position: absolute;
  inset-inline: 0;
  top: 0;
  height: 35%;
  background: linear-gradient(
    to bottom,
    transparent,
    color-mix(in oklab, var(--ui-primary) 35%, transparent) 85%,
    var(--ui-primary)
  );
  animation: recommender-scan 2.2s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;
}

@keyframes recommender-scan {
  from {
    transform: translateY(-100%);
  }

  to {
    transform: translateY(290%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .recommender-scan {
    display: none;
  }

  .progress-message-enter-active,
  .progress-message-leave-active {
    transition: none;
  }
}
</style>
