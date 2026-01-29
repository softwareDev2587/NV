<template>
  <div class="w-full h-full relative">
    <GoogleMap
      :api-key="config.public.googleMapsApiKey || ''"
      class="w-full h-full"
      :center="center"
      :zoom="zoom"
    >
      <MapsMarker v-for="prospect in prospects" :key="prospect.id" :prospect="prospect" />
    </GoogleMap>
  </div>
</template>

<script setup lang="ts">
import { GoogleMap } from 'vue3-google-map'

const config = useRuntimeConfig()

defineProps<{
  center: { lat: number; lng: number }
  zoom: number
  prospects: any[]
}>()
</script>
