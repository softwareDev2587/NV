type LatLng = google.maps.LatLngLiteral

// La API de Google Maps la carga MapsView: hasta entonces no hay geocodificador
const getGeocoder = (): google.maps.Geocoder | null => {
  const maps = (window as Window & { google?: typeof google }).google?.maps
  return maps ? new maps.Geocoder() : null
}

export const useGeocoding = () => {
  const toast = useToast()
  const { t } = useI18n()

  const geocode = async (address: string): Promise<LatLng | null> => {
    try {
      const geocoder = getGeocoder()
      if (!geocoder) return null

      const { results } = await geocoder.geocode({ address })
      const location = results?.[0]?.geometry.location
      return location ? { lat: location.lat(), lng: location.lng() } : null
    } catch {
      return null
    }
  }

  const reverseGeocode = async (lat: number, lng: number): Promise<string | null> => {
    try {
      const geocoder = getGeocoder()
      if (!geocoder) return null

      const { results } = await geocoder.geocode({ location: { lat, lng } })
      return results?.[0]?.formatted_address ?? null
    } catch {
      return null
    }
  }

  // Posición del usuario, o null si el navegador no la da (con toast si falla la petición)
  const geolocate = (): Promise<LatLng | null> =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null)
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({ lat: position.coords.latitude, lng: position.coords.longitude })
        },
        (error) => {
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
          resolve(null)
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      )
    })

  return { geocode, reverseGeocode, geolocate }
}
