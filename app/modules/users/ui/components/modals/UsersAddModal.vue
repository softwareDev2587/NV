<template>
  <UModal v-model:open="isOpen" :title="t('createUser.title')" :ui="{ content: 'sm:max-w-2xl' }">
    <template #body>
      <UForm :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
        <div class="grid grid-cols-2 gap-4">
          <UFormField :label="t('createUser.form.name')" name="name">
            <UInput v-model="state.name" class="w-full" />
          </UFormField>

          <UFormField :label="t('createUser.form.surname')" name="surname">
            <UInput v-model="state.surname" class="w-full" />
          </UFormField>

          <UFormField :label="t('createUser.form.surname2')" name="surname2">
            <UInput v-model="state.surname2" class="w-full" />
          </UFormField>

          <UFormField :label="t('createUser.form.email')" name="email">
            <UInput v-model="state.email" type="email" class="w-full" autocomplete="off" />
          </UFormField>

          <UFormField :label="t('createUser.form.password')" name="password">
            <UInput v-model="state.password" class="w-full" />
          </UFormField>

          <UFormField :label="t('createUser.form.phone')" name="phoneNumber">
            <UInput v-model="state.phoneNumber" class="w-full" />
          </UFormField>

          <UFormField :label="t('createUser.form.role')" name="role">
            <USelect v-model="state.role" :items="roleOptions" value-key="value" class="w-full" />
          </UFormField>

          <UFormField :label="t('createUser.form.status')" name="status">
            <USelect
              v-model="state.status"
              :items="statusOptions"
              value-key="value"
              class="w-full"
            />
          </UFormField>

          <UFormField :label="t('createUser.form.avatar')" name="avatar" class="col-span-2">
            <UInput type="file" class="w-full" @change="onFileChange" />
          </UFormField>
        </div>

        <div class="flex justify-end gap-3 pt-4">
          <UButton
            :label="t('createUser.form.cancelCta')"
            color="neutral"
            variant="ghost"
            size="lg"
            @click="onCancel"
          />
          <UButton
            type="submit"
            :label="t('createUser.form.submitCta')"
            color="primary"
            size="lg"
            icon="i-lucide-user-plus"
            :loading="loading"
          />
        </div>
      </UForm>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '#ui/types'
import type { UserRole } from '~/modules/users/domain'
import type { SelectItem } from '@nuxt/ui'

const isOpen = defineModel<boolean>({ required: true })

const emit = defineEmits<{
  (e: 'success'): void
}>()

const { t } = useI18n()
const { createUser, loading, roles, fetchRoles } = useUsers()

const state = reactive({
  name: '',
  surname: '',
  surname2: '',
  email: '',
  password: '',
  phoneNumber: '',
  role: undefined as UserRole | undefined,
  status: 'active' as 'active' | 'inactive',
  avatar: null as File | null
})

const schema = z.object({
  name: z.string().min(1, t('validation.required')),
  surname: z.string().min(1, t('validation.required')),
  surname2: z.string().optional(),
  email: z.string().email(t('validation.email')),
  password: z
    .string()
    .min(6, t('validation.passwordMinLength'))
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)\S{6,}$/, t('validation.passwordRegex')),
  phoneNumber: z.string().optional(),
  role: z.custom<UserRole>().refine((val) => val, t('validation.required')),
  status: z.enum(['active', 'inactive']),
  avatar: z.any().optional()
})

type Schema = z.output<typeof schema>

const roleOptions = computed(() => {
  return roles.value.map((role) => ({
    label: t(`userRoles.${role}`),
    value: role
  })) as SelectItem[]
})

const statusOptions = [
  { label: t('usersTable.activeState.active'), value: 'active' },
  { label: t('usersTable.activeState.inactive'), value: 'inactive' }
] as SelectItem[]

const onFileChange = (e: Event) => {
  const input = e.target as HTMLInputElement
  if (input.files && input.files[0]) {
    state.avatar = input.files[0]
  }
}

const onSubmit = async (_event: FormSubmitEvent<Schema>) => {
  const success = await createUser({
    id: crypto.randomUUID(),
    email: state.email,
    password: state.password,
    name: state.name,
    surname: state.surname,
    surname2: state.surname2 || null,
    role: state.role!,
    status: state.status,
    phoneNumber: state.phoneNumber || null,
    avatar: state.avatar
  })

  if (success) {
    isOpen.value = false
    resetForm()
    emit('success')
  }
}

const resetForm = () => {
  Object.assign(state, {
    name: '',
    surname: '',
    surname2: '',
    email: '',
    password: '',
    phoneNumber: '',
    role: undefined,
    status: 'active',
    avatar: null
  })
}

const onCancel = () => {
  isOpen.value = false
  resetForm()
}
onMounted(async () => {
  if (roles.value.length === 0) {
    await fetchRoles()
  }
})
</script>
