<template>
  <div class="flex h-full w-full">
    <UDashboardPanel :ui="{ body: 'p-0 mb-10 sm:p-0' }">
      <template #header>
        <DashboardSubMenu :title="selectedPlace?.name || 'Detalle'">
          <template #right>
            <UButton
              icon="i-heroicons-x-mark"
              color="gray"
              variant="ghost"
              @click="router.back()"
            />
          </template>
        </DashboardSubMenu>
      </template>

      <template #body>
        <div class="p-4" v-if="loadingDetail">
          <USkeleton class="h-8 w-1/2 mb-4" />
          <USkeleton class="h-64 w-full" />
        </div>
        <div class="p-4 overflow-y-auto" v-else-if="selectedPlace">
          <pre class="text-xs">{{ JSON.stringify(selectedPlace, null, 2) }}</pre>
        </div>
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
import { useMaps } from '~/modules/maps/ui/composables/useMaps'

definePageMeta({
  layout: 'dashboard'
})

const route = useRoute()
const router = useRouter()
const { getPlaceDetail, selectedPlace, loadingDetail } = useMaps()

onMounted(() => {
  const id = route.params.id as string
  if (id) {
    getPlaceDetail(id)
  }
})
</script>
