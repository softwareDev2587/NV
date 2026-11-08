<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('productsPage.subtitle')" />
      </template>
      <template #body>
        <ProductsTable
          v-model:reference="filters.reference"
          v-model:description="filters.description"
          v-model:short-description="filters.shortDescription"
          v-model:format="filters.format"
          v-model:format-t-p-v="filters.formatTPV"
          :products="products"
          :loading="loading"
          :page="page"
          :limit="limit"
          :total="total"
          @update:page="changePage"
          @update:limit="changeLimit"
        />
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'dashboard',
  middleware: ['role'],
  allowedRoles: ['admin', 'commercial']
})

const { t } = useI18n()

useHead({
  title: t('productsPage.title')
})

const { products, fetchProducts, loading, page, limit, total, filters } = useProducts()

const changePage = async (newPage: number) => {
  page.value = newPage
  await fetchProducts()
}

const changeLimit = async (newLimit: number) => {
  limit.value = newLimit
  page.value = 1
  await fetchProducts()
}

onMounted(fetchProducts)
</script>
