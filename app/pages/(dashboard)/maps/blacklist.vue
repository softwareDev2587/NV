<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('mapsPage.blacklist.subtitle')">
          <template #left>
            <UButton
              icon="i-heroicons-chevron-left-20-solid"
              @click="navigateTo('/maps')"
            />
          </template>
        </DashboardSubMenu>
      </template>
      <template #body>
        <BlacklistTable
          :items="items"
          :loading="loading"
          :page="page"
          :limit="limit"
          :total="total"
          v-model:q="q"
          v-model:typeFilter="typeFilter"
          v-model:orderFilter="orderFilter"
          @update:page="
            (p) => {
              page = p
              fetchBlacklist()
            }
          "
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

const {
  items,
  total,
  page,
  limit,
  loading,
  q,
  typeFilter,
  orderFilter,
  fetchBlacklist,
  removeFromBlacklist
} = useBlacklist()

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
