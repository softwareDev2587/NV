<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('recommender.subtitle')" />
      </template>
      <template #body>
        <div class="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-4">
          <RecommenderProgress
            v-if="status === 'reading' || status === 'matching'"
            :status="status"
            :photos="photos"
          />

          <template v-else>
            <RecommenderResult
              v-if="status === 'done' && recommendation"
              :recommendation="recommendation"
              :selected-ids="selectedIds"
              :context="context"
              @toggle="toggleSelection"
              @select-all="selectAll"
              @deselect-all="deselectAll"
              @edit-context="editContext"
            />

            <RecommenderQuestionnaire v-else-if="status === 'questionnaire'" v-model="context" />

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
                @add-pdf="addPdf"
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
          @continue="goToQuestionnaire"
          @back-to-photos="backToPhotos"
          @analyze="analyze"
          @cancel="cancel"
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
  context,
  analyzing,
  canAddPhotos,
  canEditPhotos,
  addPhotos,
  addPdf,
  removePhoto,
  analyze,
  retry,
  cancel,
  toggleSelection,
  selectAll,
  deselectAll,
  goToQuestionnaire,
  editContext,
  backToPhotos,
  reset,
  createBudget
} = useMenuRecommender()
</script>
