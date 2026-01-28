<template>
  <section class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
    <UserKpiItem v-for="kpi in kpis" :key="kpi.labelKey" :kpi="kpi" />
  </section>
</template>

<script setup lang="ts">
import type { Users } from '~/modules/users/domain'

const props = defineProps<{
  kpis: Users['totalByRole']
}>()

const kpis = computed(() => [
  {
    total: props.kpis.all,
    iconName: 'i-heroicons-users',
    labelKey: 'usersKpis.all',
    iconColor: 'text-primary-500'
  },
  {
    total: props.kpis.active,
    iconName: 'i-heroicons-check-circle',
    labelKey: 'usersKpis.active',
    iconColor: 'text-green-500'
  },
  {
    total: props.kpis.admin,
    iconName: 'i-heroicons-user-group',
    labelKey: 'usersKpis.admin',
    iconColor: 'text-blue-500'
  },
  {
    total: props.kpis.commercial,
    iconName: 'i-heroicons-briefcase',
    labelKey: 'usersKpis.commercial',
    iconColor: 'text-yellow-500'
  }
])
</script>
