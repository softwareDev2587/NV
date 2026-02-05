<template>
  <div v-if="photo" class="w-full h-48 md:h-[260px] relative group overflow-hidden">
    <img
      :src="photo"
      :alt="name"
      class="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
    />
    <div class="absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-transparent"></div>

    <div class="absolute bottom-0 left-0 px-6 py-5 w-full">
      <p v-if="address" class="text-xs md:text-sm text-white/80 flex items-center gap-2 truncate">
        <UIcon name="i-heroicons-map-pin" class="h-4 w-4" />
        <span class="truncate">{{ address }}</span>
      </p>
      <p v-if="description" class="text-sm text-white/75 leading-snug line-clamp-2 max-w-3xl">
        {{ description }}
      </p>
      <h2 class="text-white font-bold text-2xl md:text-3xl drop-shadow-md truncate mt-4">
        {{ name }}
      </h2>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  photo?: string
  name?: string
  address?: string
  description?: string
}>()
</script>
