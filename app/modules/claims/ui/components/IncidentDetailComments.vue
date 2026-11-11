<template>
  <section>
    <h2 class="flex items-center gap-2 font-semibold">
      <UIcon name="i-lucide-message-square" class="text-primary size-5" />
      {{ t('claims.incidents.detail.comments.title', { count: comments.length }) }}
    </h2>

    <UForm
      v-if="canComment"
      :schema="schema"
      :state="newComment"
      class="mt-3 space-y-2"
      @submit="handleAdd"
    >
      <UFormField name="text">
        <UTextarea
          v-model="newComment.text"
          :placeholder="t('claims.incidents.detail.comments.placeholder')"
          :rows="3"
          autoresize
          class="w-full"
          :disabled="saving"
        />
      </UFormField>
      <div class="flex items-center justify-between gap-3">
        <span class="text-muted text-xs">
          {{
            t('claims.incidents.detail.comments.counter', {
              count: newComment.text.length,
              max: CLAIM_LIMITS.maxCommentLength
            })
          }}
        </span>
        <UButton
          type="submit"
          icon="i-lucide-send"
          :label="t('claims.incidents.detail.comments.add')"
          :loading="saving && !editingId"
        />
      </div>
    </UForm>

    <p v-if="!comments.length" class="text-muted mt-4 text-sm">
      {{ t('claims.incidents.detail.comments.empty') }}
    </p>

    <ul v-else class="mt-4 space-y-3">
      <li
        v-for="comment in comments"
        :key="comment.id"
        class="bg-elevated ring-default rounded-xl p-3 ring"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0 text-sm">
            <p class="truncate font-medium">{{ comment.author.name }}</p>
            <p class="text-muted text-xs">
              {{ formatDate(comment.createdAt) }} · {{ formatTime(comment.createdAt) }}
              <span v-if="comment.edited">
                · {{ t('claims.incidents.detail.comments.edited') }}
              </span>
            </p>
          </div>

          <div v-if="isOwn(comment) && editingId !== comment.id" class="flex shrink-0 gap-1">
            <UButton
              icon="i-lucide-pencil"
              color="neutral"
              variant="ghost"
              size="xs"
              :aria-label="t('claims.incidents.detail.comments.edit')"
              @click="startEdit(comment)"
            />
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              size="xs"
              :aria-label="t('claims.incidents.detail.comments.delete')"
              @click="commentToDelete = comment"
            />
          </div>
        </div>

        <UForm
          v-if="editingId === comment.id"
          :schema="schema"
          :state="editState"
          class="mt-2 space-y-2"
          @submit="handleUpdate(comment.id)"
        >
          <UFormField name="text">
            <UTextarea v-model="editState.text" :rows="3" autoresize class="w-full" />
          </UFormField>
          <div class="flex items-center justify-between gap-3">
            <span class="text-muted text-xs">
              {{
                t('claims.incidents.detail.comments.counter', {
                  count: editState.text.length,
                  max: CLAIM_LIMITS.maxCommentLength
                })
              }}
            </span>
            <div class="flex gap-2">
              <UButton
                color="neutral"
                variant="ghost"
                size="sm"
                :label="t('claims.incidents.detail.comments.cancel')"
                :disabled="saving"
                @click="cancelEdit"
              />
              <UButton
                type="submit"
                size="sm"
                :label="t('claims.incidents.detail.comments.save')"
                :loading="saving"
              />
            </div>
          </div>
        </UForm>
        <p v-else class="mt-2 text-sm whitespace-pre-line">{{ comment.text }}</p>
      </li>
    </ul>

    <UModal
      v-model:open="deleteModalOpen"
      :title="t('claims.incidents.detail.comments.deleteTitle')"
      :description="t('claims.incidents.detail.comments.deleteConfirm')"
    >
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            :label="t('claims.incidents.detail.comments.cancel')"
            :disabled="saving"
            @click="deleteModalOpen = false"
          />
          <UButton
            color="error"
            :label="t('claims.incidents.detail.comments.delete')"
            :loading="saving"
            @click="handleDelete"
          />
        </div>
      </template>
    </UModal>
  </section>
</template>

<script setup lang="ts">
import * as z from 'zod'
import { CLAIM_LIMITS, type IncidentComment } from '../../domain'
import { formatDate, formatTime } from '~/modules/shared/utils/date'

// Las acciones son funciones (no eventos) porque el componente necesita saber si la mutación salió bien
const { comments, canComment, currentUserId, saving, onAdd, onUpdate, onDelete } = defineProps<{
  comments: IncidentComment[]
  canComment: boolean
  currentUserId: string | null
  saving: boolean
  onAdd: (text: string) => Promise<boolean>
  onUpdate: (commentId: string, text: string) => Promise<boolean>
  onDelete: (commentId: string) => Promise<boolean>
}>()

const { t } = useI18n()
const toast = useToast()

const schema = z.object({
  text: z
    .string()
    .trim()
    .min(1, t('claims.incidents.detail.comments.errors.required'))
    .max(
      CLAIM_LIMITS.maxCommentLength,
      t('claims.incidents.detail.comments.errors.tooLong', { max: CLAIM_LIMITS.maxCommentLength })
    )
})

const newComment = reactive({ text: '' })
const editState = reactive({ text: '' })
const editingId = ref<string | null>(null)
const commentToDelete = ref<IncidentComment | null>(null)
const deleteModalOpen = computed({
  get: () => commentToDelete.value !== null,
  set: (open) => {
    if (!open) commentToDelete.value = null
  }
})

const isOwn = (comment: IncidentComment) =>
  canComment && currentUserId !== null && comment.author.id === currentUserId

const startEdit = (comment: IncidentComment) => {
  editingId.value = comment.id
  editState.text = comment.text
}

const cancelEdit = () => {
  editingId.value = null
}

const handleAdd = async () => {
  const ok = await onAdd(newComment.text.trim())
  if (ok) {
    newComment.text = ''
    toast.add({ title: t('claims.incidents.detail.comments.added'), color: 'success' })
  }
}

const handleUpdate = async (commentId: string) => {
  const ok = await onUpdate(commentId, editState.text.trim())
  if (ok) {
    editingId.value = null
    toast.add({ title: t('claims.incidents.detail.comments.updated'), color: 'success' })
  }
}

const handleDelete = async () => {
  if (!commentToDelete.value) return
  const ok = await onDelete(commentToDelete.value.id)
  if (ok) {
    toast.add({ title: t('claims.incidents.detail.comments.deleted'), color: 'success' })
  }
  commentToDelete.value = null
}
</script>
