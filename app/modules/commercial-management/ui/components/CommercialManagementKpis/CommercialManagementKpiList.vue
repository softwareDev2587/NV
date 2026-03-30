<template>
  <section class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
    <CommercialManagementKpiItem v-for="kpi in kpis" :key="kpi.labelKey" :kpi="kpi" />
  </section>
</template>

<script setup lang="ts">
import type { CommercialPlaces } from '~/modules/commercial-management/domain'

const props = defineProps<{
  counters: CommercialPlaces['counters']
}>()

const kpis = computed(() => [
  {
    total: props.counters.uncontacted,
    iconName: 'i-heroicons-phone-x-mark',
    labelKey: 'commercialManagementKpis.uncontacted',
    iconColor: 'text-gray-500'
  },
  {
    total: props.counters.visited,
    iconName: 'i-heroicons-eye',
    labelKey: 'commercialManagementKpis.visited',
    iconColor: 'text-blue-500'
  },
  {
    total: props.counters.inNegotiation,
    iconName: 'i-heroicons-clock',
    labelKey: 'commercialManagementKpis.inNegotiation',
    iconColor: 'text-yellow-500'
  },
  {
    total: props.counters.closed,
    iconName: 'i-heroicons-check-circle',
    labelKey: 'commercialManagementKpis.closed',
    iconColor: 'text-green-500'
  }
])
</script>
