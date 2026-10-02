import { mapsRepository } from '../../infra/mapsRepository'
import type { Place, PlaceDetail } from '../../domain'
import type { CommercialListItem } from '../../domain/PlaceDetail'

export const useMaps = () => {
  const repository = mapsRepository()
  const route = useRoute()
  const router = useRouter()

  const initialLat = route.query.lat ? parseFloat(route.query.lat as string) : 37.9922
  const initialLng = route.query.lng ? parseFloat(route.query.lng as string) : -1.1307
  const initialRadius = route.query.radius ? parseInt(route.query.radius as string) : 5
  const initialQuery = route.query.q ? (route.query.q as string) : ''

  const toast = useToast()
  const { t } = useI18n()

  const center = ref({ lat: initialLat, lng: initialLng })
  const zoom = ref(13)
  const radius = ref(initialRadius)

  const prospects = ref<Place[]>([])
  const loading = ref(false)

  const selectedPlace = ref<PlaceDetail | null>(null)
  const loadingDetail = ref(false)
  const loadingAssignment = ref(false)
  const commercials = ref<CommercialListItem[]>([])
  const loadingCommercials = ref(false)

  const hasSearched = ref(!!(route.query.lat && route.query.lng))

  const userLocation = ref<{ lat: number; lng: number } | null>(null)

  const searchQuery = ref(initialQuery)
  const hoveredProspectId = ref<string | null>(null)

  const updateUrl = () => {
    router.replace({
      query: {
        ...route.query,
        lat: center.value.lat.toString(),
        lng: center.value.lng.toString(),
        radius: radius.value.toString(),
        q: searchQuery.value
      }
    })
  }

  const geocode = async (address: string): Promise<{ lat: number; lng: number } | null> => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (!(window as any).google?.maps) return null

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (!(window as any).google?.maps) return null

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
        updateUrl()
      },
      (error) => {
        console.error('Error getting location', error)
        let message = t('geolocation.error')

        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = t('geolocation.permissionDenied')
            break
          case error.POSITION_UNAVAILABLE:
            message = t('geolocation.positionUnavailable')
            break
          case error.TIMEOUT:
            message = t('geolocation.timeout')
            break
        }

        toast.add({
          title: message,
          color: 'error'
        })
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  const searchProspects = async (skipGeocode = false) => {
    loading.value = true
    hasSearched.value = true

    try {
      if (searchQuery.value && !skipGeocode) {
        const coords = await geocode(searchQuery.value)
        if (coords) {
          center.value = coords
        }
      }

      const radiusInMeters = radius.value * 1000
      prospects.value = await repository.getNearbyPlaces(
        center.value.lat,
        center.value.lng,
        radiusInMeters
      )

      updateUrl()
    } catch (error) {
      console.error('Error searching prospects', error)
    } finally {
      loading.value = false
    }
  }

  const getPlaceDetail = async (id: string) => {
    loadingDetail.value = true
    try {
      selectedPlace.value = await repository.getPlaceDetail(id)
    } catch (error) {
      console.error('Error getting place detail', error)
    } finally {
      loadingDetail.value = false
    }
  }

  const adminAssignCommercial = async (assign: boolean, userId: string | null) => {
    if (!selectedPlace.value) return

    loadingAssignment.value = true
    try {
      await repository.assignCommercialAdmin(selectedPlace.value.id, assign, userId)
      selectedPlace.value = await repository.getPlaceDetail(selectedPlace.value.id)

      toast.add({
        title: assign
          ? t('mapsPage.commercial.assignSuccess')
          : t('mapsPage.commercial.unassignSuccess'),
        color: 'success'
      })
    } catch (error: unknown) {
      const err = error as { data?: { errorCode?: string; message?: string } }
      const errorMessage = err?.data?.errorCode || err?.data?.message || ''

      console.error(error)
      toast.add({
        title: 'Error',
        description: errorMessage || t('mapsPage.commercial.error'),
        color: 'error'
      })
    } finally {
      loadingAssignment.value = false
    }
  }

  const selfAssignCommercial = async (assign: boolean) => {
    if (!selectedPlace.value) return

    loadingAssignment.value = true
    try {
      await repository.selfAssignCommercial(selectedPlace.value.id, assign)
      selectedPlace.value = await repository.getPlaceDetail(selectedPlace.value.id)

      toast.add({
        title: assign
          ? t('mapsPage.commercial.assignSuccess')
          : t('mapsPage.commercial.unassignSuccess'),
        color: 'success'
      })
    } catch (error: unknown) {
      const err = error as { data?: { errorCode?: string; message?: string } }
      const errorMessage = err?.data?.errorCode || err?.data?.message || ''
      toast.add({
        title: 'Error',
        description: errorMessage || t('mapsPage.commercial.error'),
        color: 'error'
      })
    } finally {
      loadingAssignment.value = false
    }
  }

  const loadingClient = ref(false)

  const toggleClientAssignment = async (
    clientId: string,
    placeId: string,
    isCurrentlyClient: boolean
  ) => {
    if (!selectedPlace.value) return

    loadingClient.value = true
    try {
      await repository.assignPlaceToClient(clientId, isCurrentlyClient ? null : placeId)
      selectedPlace.value = await repository.getPlaceDetail(selectedPlace.value.id)

      toast.add({
        title: isCurrentlyClient
          ? t('mapsPage.client.removeSuccess')
          : t('mapsPage.client.assignSuccess'),
        color: 'success'
      })
    } catch (error: unknown) {
      const err = error as { data?: { errorCode?: string; message?: string } }
      const errorMessage = err?.data?.errorCode || err?.data?.message || ''
      toast.add({
        title: 'Error',
        description: errorMessage || t('mapsPage.client.error'),
        color: 'error'
      })
    } finally {
      loadingClient.value = false
    }
  }

  const fetchCommercials = async () => {
    loadingCommercials.value = true
    try {
      commercials.value = await repository.getCommercials()
    } catch (error: unknown) {
      console.error('Error fetching commercials:', error)
      const errorCode = (error as { data?: { errorCode?: string } })?.data?.errorCode || ''
      toast.add({
        title: 'Error',
        description:
          errorCode === 'error.nyv.common.forbidden'
            ? t('mapsPage.commercial.forbiddenList')
            : t('mapsPage.commercial.error'),
        color: 'error'
      })
    } finally {
      loadingCommercials.value = false
    }
  }

  onMounted(() => {
    if (route.query.lat && route.query.lng) {
      searchProspects(true)
    }
  })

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
    selectedPlace,
    loadingDetail,
    loadingAssignment,
    commercials,
    loadingCommercials,
    geolocate,
    searchProspects,
    getPlaceDetail,
    adminAssignCommercial,
    selfAssignCommercial,
    loadingClient,
    toggleClientAssignment,
    fetchCommercials
  }
}
