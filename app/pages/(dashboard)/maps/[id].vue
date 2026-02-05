<template>
  <div>
    <p>DETALLE BMG</p>
    <div v-if="loadingDetail">Cargando...</div>
    <div v-else-if="selectedPlace">
      <h1>{{ selectedPlace.name }}</h1>
      <pre>{{ JSON.stringify(selectedPlace, null, 2) }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useMaps } from '~/modules/maps/ui/composables/useMaps'

const route = useRoute()
const { getPlaceDetail, selectedPlace, loadingDetail } = useMaps()

onMounted(() => {
  const id = route.params.id as string
  if (id) {
    getPlaceDetail(id)
  }
})
</script>
