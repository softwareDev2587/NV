<template>
  <div class="w-full h-full relative">
    <GoogleMap
      ref="mapRef"
      :api-key="config.public.googleMapsApiKey || ''"
      class="w-full h-full"
      :center="center"
      :zoom="zoom"
      :options="{ styles: mapStyles, clickableIcons: false }"
    >
      <MapsMarker
        v-for="prospect in prospects"
        :key="prospect.id"
        :prospect="prospect"
        :is-hovered="hoveredProspectId === prospect.id"
        :is-selected="selectedProspectId === prospect.id"
        @toggle-select="toggleSelection(prospect.id)"
      />

      <!-- User Location Marker -->
      <Marker
        v-if="userLocation"
        :options="{
          position: userLocation,
          icon: 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png',
          title: t('mapsPage.prospection.userLocation')
        }"
      />

      <!-- Search Center Marker -->
      <Marker
        :options="{
          position: center,
          title: t('mapsPage.prospection.searchCenter')
        }"
      />
    </GoogleMap>
  </div>
</template>

<script setup lang="ts">
import { GoogleMap, Marker } from 'vue3-google-map'
import type { Place } from '../../domain'

const config = useRuntimeConfig()
const { t } = useI18n()

const props = defineProps<{
  center: google.maps.LatLngLiteral
  zoom: number
  prospects: Place[]
  userLocation?: google.maps.LatLngLiteral | null
  hoveredProspectId?: string | null
}>()

const mapRef = ref<InstanceType<typeof GoogleMap> | null>(null)

const selectedProspectId = ref<string | null>(null)

const toggleSelection = (id: string) => {
  if (selectedProspectId.value === id) {
    selectedProspectId.value = null
  } else {
    selectedProspectId.value = id
  }
}

const mapStyles: google.maps.MapTypeStyle[] = [
  {
    featureType: 'poi',
    stylers: [{ visibility: 'off' }]
  },
  {
    featureType: 'transit',
    stylers: [{ visibility: 'off' }]
  }
]

watch(
  () => props.prospects,
  (newProspects) => {
    const map = mapRef.value?.map
    if (newProspects.length > 0 && map) {
      const bounds = new google.maps.LatLngBounds()

      newProspects.forEach((p) => {
        if (p.location?.latitude && p.location?.longitude) {
          bounds.extend({ lat: p.location.latitude, lng: p.location.longitude })
        }
      })

      map.fitBounds(bounds)
    }
  },
  { deep: true }
)
</script>
