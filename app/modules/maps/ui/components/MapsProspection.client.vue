<template>
  <div class="flex h-full">
    <div class="w-full md:w-5/12 lg:w-4/12 flex flex-col h-full">
      <MapsFilters
        :search-query="searchQuery"
        :radius="radius"
        :loading="loading"
        @update:search-query="searchQuery = $event"
        @update:radius="radius = $event"
        @geolocate="geolocate"
        @search="searchProspects"
      />

      <MapsProspectList
        :prospects="prospects"
        :loading="loading"
        :has-searched="hasSearched"
        @hover:prospect="hoveredProspectId = $event"
      />
    </div>

    <div
      class="absolute inset-0 md:static md:flex-1 h-full w-full bg-gray-100 dark:bg-gray-800"
      :class="{ 'hidden md:block': !showMapMobile }"
    >
      <MapsView
        :center="center"
        :zoom="zoom"
        :prospects="prospects"
        :user-location="userLocation"
        :hovered-prospect-id="hoveredProspectId"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import MapsFilters from './MapsFilters.vue'
import MapsProspectList from './MapsProspectList.vue'
import MapsView from './MapsView.vue'
import { useMapsSearch } from '../composables/useMapsSearch'

defineProps<{ showMapMobile: boolean }>()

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
} = useMapsSearch()
</script>
