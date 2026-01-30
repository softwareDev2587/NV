<template>
  <div class="flex h-full">
    <!-- Left Panel: Search & List -->
    <div class="w-full md:w-5/12 lg:w-4/12 flex flex-col h-full">
      <!-- Compact Search Card -->
      <MapsFilters
        :search-query="searchQuery"
        :radius="radius"
        :loading="loading"
        @update:search-query="searchQuery = $event"
        @update:radius="radius = $event"
        @geolocate="geolocate"
        @search="searchProspects"
      />

      <!-- Results List -->
      <MapsProspectList
        :prospects="prospects"
        :loading="loading"
        :has-searched="hasSearched"
        @hover:prospect="hoveredProspectId = $event"
      />
    </div>

    <!-- Right Panel: Map -->
    <div
      class="absolute inset-0 md:static md:flex-1 h-full w-full bg-gray-100"
      :class="{ 'hidden md:block': !showMapMobile }"
    >
      <MapsView
        :center="center"
        :zoom="zoom"
        :prospects="prospects"
        :user-location="userLocation"
        :hovered-prospect-id="hoveredProspectId"
      />

      <!-- Mobile Toggle Button -->
      <div class="absolute bottom-4 left-1/2 transform -translate-x-1/2 md:hidden z-20">
        <UButton label="Ver lista" icon="i-heroicons-list-bullet" @click="showMapMobile = false" />
      </div>
    </div>

    <!-- Mobile Show Map Trigger (Floating) -->
    <div class="fixed bottom-6 left-1/2 transform -translate-x-1/2 md:hidden z-50">
      <UButton
        v-if="!showMapMobile"
        label="Mapa"
        icon="i-heroicons-map"
        @click="showMapMobile = true"
        class="shadow-xl"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import MapsFilters from './MapsFilters.vue'
import MapsProspectList from './MapsProspectList.vue'
import MapsView from './MapsView.vue'
import { useMaps } from '../composables/useMaps'

const {
  center,
  zoom,
  radius,
  loading,
  hasSearched,
  prospects,
  geolocate,
  searchProspects,
  userLocation,
  searchQuery,
  hoveredProspectId
} = useMaps()

const showMapMobile = ref(false)
</script>
