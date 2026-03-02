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
          title: 'Tu ubicación'
        }"
      />

      <!-- Search Center Marker -->
      <Marker
        :options="{
          position: center,
          title: 'Zona de búsqueda'
        }"
      />
    </GoogleMap>
  </div>
</template>

<script setup lang="ts">
import { GoogleMap, Marker } from 'vue3-google-map'

const config = useRuntimeConfig()

const props = defineProps<{
  center: { lat: number; lng: number }
  zoom: number
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  prospects: any[]
  userLocation?: { lat: number; lng: number } | null
  hoveredProspectId?: string | null
}>()

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapRef = ref<any>(null)

const selectedProspectId = ref<string | null>(null)

const toggleSelection = (id: string) => {
  if (selectedProspectId.value === id) {
    selectedProspectId.value = null
  } else {
    selectedProspectId.value = id
  }
}

const mapStyles = [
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
    if (newProspects.length > 0 && mapRef.value?.map) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const bounds = new (window as any).google.maps.LatLngBounds()

      newProspects.forEach((p) => {
        if (p.location?.latitude && p.location?.longitude) {
          bounds.extend({ lat: p.location.latitude, lng: p.location.longitude })
        } else if (p.geometry?.location) {
          bounds.extend(p.geometry.location)
        } else if (p.lat && p.lng) {
          bounds.extend({ lat: p.lat, lng: p.lng })
        }
      })

      mapRef.value.map.fitBounds(bounds)
    }
  },
  { deep: true }
)
</script>
