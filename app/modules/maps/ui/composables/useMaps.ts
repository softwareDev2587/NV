

export const useMaps = () => {
  const center = ref({ lat: 37.9922, lng: -1.1307 })
  const zoom = ref(13)
  const radius = ref(5)

  const prospects = ref<any[]>([])
  const loading = ref(false)

  const hasSearched = ref(false)

  const geolocate = () => {
    if (!navigator.geolocation) {
      console.warn('Geolocation is not supported by this browser.')
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        center.value = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        }
        zoom.value = 15
      },
      (error) => {
        console.error('Error getting location', error)
      }
    )
  }

  const searchProspects = async () => {
    loading.value = true
    hasSearched.value = true
    console.log('Searching prospects at', center.value, 'with radius', radius.value)

    // Mock data
    const mockProspects = [
      { id: '1', name: 'Restaurante El Churra', address: 'Calle Obispo Sancho Dávila, 13', lat: 37.9942, lng: -1.1300, type: 'restaurant' },
      { id: '2', name: 'Bar Los Zagales', address: 'Calle Polo de Medina, 4', lat: 37.9838, lng: -1.1280, type: 'bar' },
      { id: '3', name: 'La Pequeña Taberna', address: 'Plaza San Juan, 7', lat: 37.9860, lng: -1.1250, type: 'restaurant' },
      { id: '4', name: 'Madre de Dios', address: 'Calle Madre de Dios, 15', lat: 37.9800, lng: -1.1350, type: 'bar' },
      { id: '5', name: 'Restaurante Salzillo', address: 'Calle Cánovas del Castillo, 28', lat: 37.9900, lng: -1.1320, type: 'restaurant' },
    ]

    setTimeout(() => {
      prospects.value = mockProspects
      loading.value = false
    }, 1000)
  }

  return {
    center,
    zoom,
    radius,
    prospects,
    loading,
    hasSearched,
    geolocate,
    searchProspects
  }
}
