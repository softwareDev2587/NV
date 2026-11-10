import { mapsRepository } from '../../infra'
import type { Place } from '../../domain'

export const useMapsSearch = () => {
  const repository = mapsRepository()
  const route = useRoute()
  const router = useRouter()
  const { geocode, reverseGeocode, geolocate: getUserPosition } = useGeocoding()

  const initialLat = route.query.lat ? parseFloat(route.query.lat as string) : 37.9922
  const initialLng = route.query.lng ? parseFloat(route.query.lng as string) : -1.1307
  const initialRadius = route.query.radius ? parseInt(route.query.radius as string) : 5
  const initialQuery = route.query.q ? (route.query.q as string) : ''

  const center = ref({ lat: initialLat, lng: initialLng })
  const zoom = ref(13)
  const radius = ref(initialRadius)

  const prospects = ref<Place[]>([])
  const loading = ref(false)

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

  const geolocate = async () => {
    const pos = await getUserPosition()
    if (!pos) return

    center.value = pos
    userLocation.value = pos
    zoom.value = 15

    const address = await reverseGeocode(pos.lat, pos.lng)
    if (address) {
      searchQuery.value = address
    }
    updateUrl()
  }

  // Sin toast: un fallo de la búsqueda deja la lista como estaba (SPEC 23)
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
    } catch {
      // Se mantiene el comportamiento anterior: sin aviso
    } finally {
      loading.value = false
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
    geolocate,
    searchProspects
  }
}
