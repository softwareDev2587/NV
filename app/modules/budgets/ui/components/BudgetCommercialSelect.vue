<template>
  <USelectMenu
    ref="selectMenu"
    v-model.nullable="commercial"
    v-model:search-term="searchTerm"
    :items="options"
    by="id"
    ignore-filter
    :loading="loading"
    icon="i-lucide-briefcase"
    :placeholder="t('budgets.header.commercialPlaceholder')"
    :search-input="{ placeholder: t('budgets.header.commercialSearchPlaceholder') }"
    class="w-full"
    @update:open="onOpenChange"
  />
</template>

<script setup lang="ts">
import { useInfiniteScroll } from '@vueuse/core'
import type { BudgetCommercialOption } from '../../domain'

const commercial = defineModel<BudgetCommercialOption | null>({ required: true })

const { t } = useI18n()
const { options, searchTerm, loading, hasMore, loadIfEmpty, loadMore } = useBudgetCommercialSelect()

const selectMenu = useTemplateRef('selectMenu')

useInfiniteScroll(() => selectMenu.value?.viewportRef, loadMore, {
  distance: 10,
  canLoadMore: () => hasMore.value && !loading.value
})

const onOpenChange = (open: boolean) => {
  if (open) loadIfEmpty()
}
</script>
