<template>
  <UModal v-model:open="isOpen" :title="t('changePassword.title')">
    <template #body>
      <UForm :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
        <UFormField :label="t('changePassword.form.newPassword')" name="newPassword">
          <UInput v-model="state.newPassword" type="password" class="w-full" />
        </UFormField>

        <div class="flex justify-end gap-3 pt-4">
          <UButton
            :label="t('changePassword.form.cancelCta')"
            color="neutral"
            variant="ghost"
            size="lg"
            @click="onCancel"
          />
          <UButton
            type="submit"
            :label="t('changePassword.form.submitCta')"
            color="primary"
            size="lg"
            icon="i-lucide-key-round"
            :loading="loading"
            @click="onSubmit"
          />
        </div>
      </UForm>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { z } from 'zod'

const props = defineProps<{
  userId: string
}>()

const isOpen = defineModel<boolean>({ required: true })

const emit = defineEmits<{
  (e: 'success'): void
}>()

const { t } = useI18n()
const { changePassword, loading } = useUsers()

const state = reactive({
  newPassword: ''
})

const schema = z.object({
  newPassword: z
    .string()
    .min(6, t('validation.passwordMinLength'))
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)\S{6,}$/, t('validation.passwordRegex'))
})

const onSubmit = async () => {
  const success = await changePassword(props.userId, {
    newPassword: state.newPassword
  })

  if (success) {
    isOpen.value = false
    resetForm()
    emit('success')
  }
}

const resetForm = () => {
  state.newPassword = ''
}

const onCancel = () => {
  isOpen.value = false
  resetForm()
}
</script>
