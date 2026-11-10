<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('recommender.subtitle')" />
      </template>
      <template #body>
        <div class="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-4">
          <div
            v-if="analyzing"
            role="status"
            class="flex flex-col items-center gap-3 py-12 text-center"
          >
            <UIcon name="i-lucide-loader-circle" class="text-primary size-8 animate-spin" />
            <p class="font-medium">
              {{
                status === 'reading'
                  ? t('recommender.progress.reading')
                  : t('recommender.progress.matching')
              }}
            </p>
          </div>

          <template v-else>
            <RecommenderResult
              v-if="status === 'done' && recommendation"
              :recommendation="recommendation"
              :selected-ids="selectedIds"
              @toggle="toggleSelection"
            />

            <UEmpty
              v-else-if="status === 'notMenu'"
              icon="i-lucide-scan-text"
              :title="t('recommender.empty.notMenu.title')"
              :description="t('recommender.empty.notMenu.description')"
              :actions="[
                {
                  label: t('recommender.empty.notMenu.action'),
                  color: 'primary',
                  onClick: backToPhotos
                }
              ]"
            />

            <UEmpty
              v-else-if="status === 'noProducts'"
              icon="i-lucide-package-search"
              :title="t('recommender.empty.noProducts.title')"
              :description="t('recommender.empty.noProducts.description')"
              :actions="[
                {
                  label: t('recommender.empty.noProducts.action'),
                  color: 'primary',
                  onClick: reset
                }
              ]"
            />

            <template v-else>
              <UAlert
                v-if="status === 'error'"
                color="error"
                variant="subtle"
                icon="i-lucide-circle-alert"
                :title="t('recommender.empty.error.title')"
                :description="t('recommender.empty.error.description')"
              />
              <RecommenderPhotoPicker
                :photos="photos"
                :max="RECOMMENDER_MAX_PHOTOS"
                :can-add="canAddPhotos"
                :can-edit="canEditPhotos"
                :processing="processingPhotos"
                @add="addPhotos"
                @remove="removePhoto"
              />
            </template>
          </template>
        </div>
      </template>
      <template v-if="status !== 'notMenu' && status !== 'noProducts'" #footer>
        <!-- El scroll lo hace el contenedor de la página: sticky mantiene la barra visible. -->
        <RecommenderActionBar
          :status="status"
          :has-photos="photos.length > 0"
          :analyzing="analyzing"
          :selected-count="selectedProducts.length"
          @analyze="analyze"
          @retry="retry"
          @reset="reset"
          @create-budget="createBudget"
        />
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
import { RECOMMENDER_MAX_PHOTOS } from '~/modules/recommender/domain'

definePageMeta({
  layout: 'dashboard',
  middleware: ['role'],
  allowedRoles: ['admin', 'commercial']
})

const { t } = useI18n()

useHead({
  title: t('recommender.title')
})

const {
  status,
  photos,
  processingPhotos,
  recommendation,
  selectedIds,
  selectedProducts,
  analyzing,
  canAddPhotos,
  canEditPhotos,
  addPhotos,
  removePhoto,
  analyze,
  retry,
  toggleSelection,
  backToPhotos,
  reset,
  createBudget
} = useMenuRecommender()
</script>
