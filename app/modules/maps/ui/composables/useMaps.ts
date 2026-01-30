

import { mapsRepository } from "../../infra/mapsRepository"
import type { Place } from "../../domain"

export const useMaps = () => {
  const repository = mapsRepository()
  const center = ref({ lat: 37.9922, lng: -1.1307 })
  const zoom = ref(13)
  const radius = ref(5)

  const prospects = ref<Place[]>([])
  const loading = ref(false)

  const hasSearched = ref(false)

  const userLocation = ref<{ lat: number; lng: number } | null>(null)

  const searchQuery = ref('')
  const hoveredProspectId = ref<string | null>(null)

  const geocode = async (address: string): Promise<{ lat: number; lng: number } | null> => {
    try {
      if (!(window as any).google?.maps) return null

      const geocoder = new (window as any).google.maps.Geocoder()
      const result = await geocoder.geocode({ address })

      if (result.results && result.results.length > 0) {
        const location = result.results[0].geometry.location
        return {
          lat: location.lat(),
          lng: location.lng()
        }
      }
      return null
    } catch (error) {
      console.error('Error geocoding address', error)
      return null
    }
  }

  const reverseGeocode = async (lat: number, lng: number): Promise<string | null> => {
    try {
      if (!(window as any).google?.maps) return null

      const geocoder = new (window as any).google.maps.Geocoder()
      const result = await geocoder.geocode({ location: { lat, lng } })

      if (result.results && result.results.length > 0) {
        return result.results[0].formatted_address
      }
      return null
    } catch (error) {
      console.error('Error reverse geocoding location', error)
      return null
    }
  }

  const geolocate = () => {
    if (!navigator.geolocation) {
      console.warn('Geolocation is not supported by this browser.')
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const pos = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        }
        center.value = pos
        userLocation.value = pos
        zoom.value = 15

        const address = await reverseGeocode(pos.lat, pos.lng)
        if (address) {
          searchQuery.value = address
        }
      },
      (error) => {
        console.error('Error getting location', error)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  const searchProspects = async () => {
    loading.value = true
    hasSearched.value = true

    try {
      if (searchQuery.value) {
        const coords = await geocode(searchQuery.value)
        if (coords) {
          center.value = coords
        }
      }

      const radiusInMeters = radius.value * 1000
      prospects.value = await repository.getNearbyPlaces(center.value.lat, center.value.lng, radiusInMeters)
    } catch (error) {
      console.error('Error searching prospects', error)
    } finally {
      loading.value = false
    }
  }

  return {
    center,
    zoom,
    radius,
    prospects,
    loading,
    hasSearched,
    userLocation,
    searchQuery,
    hoveredProspectId,
    geolocate,
    searchProspects
  }
}
