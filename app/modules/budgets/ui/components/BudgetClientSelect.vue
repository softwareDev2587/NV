<template>
  <USelectMenu
    ref="selectMenu"
    v-model.nullable="client"
    v-model:search-term="searchTerm"
    :items="options"
    by="id"
    ignore-filter
    :loading="loading"
    icon="i-lucide-user-round"
    :placeholder="t('budgets.header.clientPlaceholder')"
    :search-input="{ placeholder: t('budgets.header.clientSearchPlaceholder') }"
    class="w-full"
    @update:open="onOpenChange"
  />
</template>

<script setup lang="ts">
import { useInfiniteScroll } from '@vueuse/core'
import type { BudgetClientOption } from '../../domain'

const client = defineModel<BudgetClientOption | null>({ required: true })

const { t } = useI18n()
const { options, searchTerm, loading, hasMore, loadIfEmpty, loadMore } = useBudgetClientSelect()

const selectMenu = useTemplateRef('selectMenu')

useInfiniteScroll(() => selectMenu.value?.viewportRef, loadMore, {
  distance: 10,
  canLoadMore: () => hasMore.value && !loading.value
})

const onOpenChange = (open: boolean) => {
  if (open) loadIfEmpty()
}
</script>
