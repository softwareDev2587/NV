<template>
  <section v-if="bentoPhotos.length" class="space-y-3">
    <div class="flex items-center gap-2">
      <UIcon name="i-heroicons-photo" class="h-5 w-5 text-gray-400" />
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white">
        {{ t('mapsPage.gallery.title') }}
      </h3>
    </div>

    <div
      class="grid grid-cols-2 md:grid-cols-4 grid-rows-[120px_120px] sm:grid-rows-[150px_150px] lg:grid-rows-[170px_170px] gap-3"
    >
      <div
        v-for="(photo, index) in bentoPhotos"
        :key="`${photo}-${index}`"
        class="group relative overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800 ring-1 ring-gray-200/70 dark:ring-gray-800/80"
        :class="getTileClasses(index, bentoPhotos.length)"
      >
        <img
          :src="photo"
          :alt="t('mapsPage.gallery.title')"
          class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div
          class="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent"
        ></div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    photos: string[]
    maxItems?: number
  }>(),
  {
    photos: () => [],
    maxItems: 4
  }
)

const { t } = useI18n()

const bentoPhotos = computed(() => props.photos.slice(1, 1 + props.maxItems))

const getTileClasses = (index: number, _total: number) => {
  const layout = [
    'col-span-1 row-span-1 md:col-span-2 md:row-span-2',
    'col-span-1 row-span-1 md:col-span-2 md:row-span-1',
    'col-span-1 row-span-1 md:col-span-1 md:row-span-1',
    'col-span-1 row-span-1 md:col-span-1 md:row-span-1'
  ]

  const classes = layout[index] || 'col-span-1 row-span-1 md:col-span-1 md:row-span-1'

  return classes
}
</script>
