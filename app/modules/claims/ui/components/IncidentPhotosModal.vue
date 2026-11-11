<template>
  <UModal
    v-model:open="open"
    :title="t('claims.incidents.detail.photosModal.title')"
    :description="currentPhoto?.filename"
    :ui="{ content: 'sm:max-w-2xl' }"
  >
    <template #body>
      <UCarousel
        ref="carousel"
        :items="photos"
        arrows
        :start-index="startIndex"
        :prev="arrowButton(t('claims.incidents.detail.photosModal.previous'))"
        :next="arrowButton(t('claims.incidents.detail.photosModal.next'))"
        :ui="{ prev: 'sm:start-4', next: 'sm:end-4', item: 'flex justify-center' }"
        @select="onSelect"
      >
        <template #default="{ item }">
          <IncidentPhotoFallback v-if="failedPhotoIds.has(item.id)" :photo="item" class="w-full" />
          <img
            v-else
            :src="item.url"
            :alt="item.filename"
            loading="lazy"
            class="max-h-[65vh] rounded-lg object-contain"
            @error="failedPhotoIds.add(item.id)"
          />
        </template>
      </UCarousel>
    </template>

    <template #footer>
      <span class="text-muted text-sm">
        {{
          t('claims.incidents.detail.photosModal.counter', {
            current: currentIndex + 1,
            total: photos.length
          })
        }}
      </span>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { ButtonProps } from '@nuxt/ui'
import type { IncidentPhoto } from '../../domain'

const open = defineModel<boolean>('open', { required: true })

const { photos, startIndex } = defineProps<{
  photos: IncidentPhoto[]
  startIndex: number
}>()

const { t } = useI18n()

// ButtonProps no declara los atributos aria: el carrusel los pasa al botón con v-bind
const arrowButton = (label: string): ButtonProps & { 'aria-label': string } => ({
  'aria-label': label
})

type CarouselExposed = {
  emblaApi?: {
    scrollPrev: () => void
    scrollNext: () => void
  }
}

const carousel = ref<CarouselExposed | null>(null)
const currentIndex = ref(startIndex)
const failedPhotoIds = reactive(new Set<string>())

const currentPhoto = computed(() => photos[currentIndex.value])

watch(open, (isOpen) => {
  if (isOpen) currentIndex.value = startIndex
})

const onSelect = (index: number) => {
  currentIndex.value = index
}

const onKeydown = (event: KeyboardEvent) => {
  if (!open.value) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return

  event.preventDefault()
  event.stopPropagation()

  if (event.key === 'ArrowLeft') {
    carousel.value?.emblaApi?.scrollPrev()
  } else {
    carousel.value?.emblaApi?.scrollNext()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown, true))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown, true))
</script>
