<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('mapsPage.blacklist.subtitle')">
          <template #left>
            <UButton icon="i-lucide-chevron-left" @click="navigateTo('/maps')" />
          </template>
        </DashboardSubMenu>
      </template>
      <template #body>
        <BlacklistTable
          v-model:q="q"
          v-model:order-filter="orderFilter"
          :items="items"
          :loading="loading"
          :page="page"
          :limit="limit"
          :total="total"
          @update:page="
            (p) => {
              page = p
              fetchBlacklist()
            }
          "
          @update:limit="
            (l) => {
              limit = l
              page = 1
              fetchBlacklist()
            }
          "
          @view="(place) => navigateTo(`/maps/${place.id}?from=blacklist`)"
          @remove="handleRemove"
        />
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
import type { BlacklistPlace } from '~/modules/maps/domain'

definePageMeta({
  layout: 'dashboard'
})

const { t } = useI18n()
const toast = useToast()

useHead({
  title: t('mapsPage.blacklist.subtitle')
})

const { items, total, page, limit, loading, q, orderFilter, fetchBlacklist, removeFromBlacklist } =
  useBlacklist()

const handleRemove = async (place: BlacklistPlace) => {
  const success = await removeFromBlacklist(place.id)
  if (success) {
    toast.add({
      title: t('mapsPage.blacklist.table.removeSuccess'),
      color: 'success'
    })
  }
}

onMounted(() => {
  fetchBlacklist()
})
</script>
