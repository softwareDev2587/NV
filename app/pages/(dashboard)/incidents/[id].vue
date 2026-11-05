<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('claims.incidents.page.detailTitle')">
          <template #left>
            <UButton
              icon="i-heroicons-chevron-left-20-solid"
              color="neutral"
              variant="ghost"
              :aria-label="t('claims.common.back')"
              @click="goBack"
            />
          </template>
        </DashboardSubMenu>
      </template>

      <template #body>
        <div v-if="loading" class="flex justify-center py-12">
          <UIcon name="i-lucide-loader-circle" class="text-muted size-8 animate-spin" />
        </div>

        <template v-else-if="incident">
          <div>
            <div class="flex items-center justify-between gap-4">
              <p class="text-muted text-sm">{{ incident.incidentNumber }}</p>
              <IncidentStatusBadge :status="incident.status" />
            </div>
            <h1 class="text-xl font-bold sm:text-2xl">
              {{ t('claims.incidents.page.detailTitle') }}
            </h1>
            <p class="text-muted mt-1 text-sm">
              {{ t('claims.incidents.detail.subtitle') }}
            </p>
          </div>

          <IncidentDetailSummary :incident="incident" />

          <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div class="space-y-6">
              <IncidentDetailProduct :product="incident.product" />
              <USeparator />
              <IncidentDetailInfo :incident="incident" />
              <USeparator />
              <div
                class="grid gap-6"
                :class="
                  incident.photos.length ? 'md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]' : ''
                "
              >
                <IncidentDetailPhotos v-if="incident.photos.length" :photos="incident.photos" />
                <IncidentDetailComments
                  :comments="incident.comments"
                  :can-comment="canComment"
                  :current-user-id="currentUserId"
                  :saving="savingComment"
                  :on-add="addComment"
                  :on-update="updateComment"
                  :on-delete="deleteComment"
                />
              </div>
            </div>

            <div class="space-y-6">
              <IncidentDetailClientCard :client="incident.client" />
              <IncidentDetailStatusCard
                :status="incident.status"
                :can-update-status="canUpdateStatus"
                :saving="saving"
                @save="handleSaveStatus"
              />
            </div>
          </div>
        </template>
      </template>
    </UDashboardPanel>
  </div>
</template>

<script setup lang="ts">
import type { IncidentStatus } from '~/modules/claims/domain'

definePageMeta({
  layout: 'dashboard',
  middleware: ['role'],
  allowedRoles: ['admin', 'commercial']
})

const { t } = useI18n()
const toast = useToast()
const router = useRouter()

useHead({
  title: t('claims.incidents.page.detailTitle')
})

const {
  incident,
  loading,
  saving,
  savingComment,
  canUpdateStatus,
  canComment,
  currentUserId,
  fetchIncident,
  updateStatus,
  addComment,
  updateComment,
  deleteComment
} = useIncidentDetail()

const goBack = () => {
  router.back()
}

const handleSaveStatus = async (status: IncidentStatus) => {
  const saved = await updateStatus(status)

  if (saved) {
    toast.add({
      title: t('claims.incidents.detail.status.saved'),
      color: 'success'
    })
  }
}

onMounted(fetchIncident)
</script>
