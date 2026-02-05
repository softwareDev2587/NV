<template>
  <div v-if="photo" class="w-full h-48 md:h-[240px] relative group overflow-hidden">
    <img
      :src="photo"
      :alt="name"
      class="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
    />
    <div class="absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-transparent"></div>

    <div class="absolute bottom-0 left-0 px-6 py-4 w-full">
      <h2 class="text-white font-bold text-2xl md:text-3xl drop-shadow-md truncate">
        {{ name }}
      </h2>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  photo?: string
  name?: string
}>()
</script>
