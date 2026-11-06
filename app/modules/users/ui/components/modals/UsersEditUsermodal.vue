<template>
  <UModal v-model:open="isOpen" :title="t('editUser.title')" :ui="{ content: 'sm:max-w-2xl' }">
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
            :label="t('editUser.form.cancelCta')"
            color="neutral"
            variant="ghost"
            size="lg"
            @click="onCancel"
          />
          <UButton
            type="submit"
            :label="t('editUser.form.submitCta')"
            color="primary"
            size="lg"
            icon="i-lucide-save"
            :loading="loading"
            :disabled="!isDirty"
          />
        </div>
      </UForm>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '#ui/types'
import type { User, UserRole } from '~/modules/users/domain'
import type { SelectItem } from '@nuxt/ui'

const props = defineProps<{
  user: User | null
}>()

const isOpen = defineModel<boolean>({ required: true })

const emit = defineEmits<{
  (e: 'success'): void
}>()

const { t } = useI18n()
const { updateUser, loading, roles, fetchRoles } = useUsers()

const state = reactive({
  name: '',
  surname: '',
  surname2: '',
  phoneNumber: '',
  role: undefined as UserRole | undefined,
  status: 'active' as 'active' | 'inactive',
  avatar: null as File | null
})

const schema = z.object({
  name: z.string().min(1, t('validation.required')),
  surname: z.string().min(1, t('validation.required')),
  surname2: z.string().optional().nullable(),
  phoneNumber: z.string().optional().nullable(),
  role: z.custom<UserRole>().refine((val) => val, t('validation.required')),
  status: z.enum(['active', 'inactive']),
  avatar: z.any().optional().nullable()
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
  if (!props.user) return

  const success = await updateUser(props.user.id, {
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
    emit('success')
  }
}

const onCancel = () => {
  isOpen.value = false
}

watch(
  () => props.user,
  (newUser) => {
    if (newUser) {
      Object.assign(state, {
        name: newUser.name,
        surname: newUser.surname,
        surname2: newUser.surname2 || '',
        phoneNumber: newUser.phoneNumber || '',
        role: newUser.role,
        status: newUser.isActive ? 'active' : 'inactive',
        avatar: null
      })
    }
  },
  { immediate: true }
)

const isDirty = computed(() => {
  if (!props.user) return false

  const hasAvatarChanged = state.avatar !== null
  const hasNameChanged = state.name !== props.user.name
  const hasSurnameChanged = state.surname !== props.user.surname
  const hasSurname2Changed = (state.surname2 || null) !== (props.user.surname2 || null)
  const hasPhoneChanged = (state.phoneNumber || null) !== (props.user.phoneNumber || null)
  const hasRoleChanged = state.role !== props.user.role
  const hasStatusChanged = state.status !== (props.user.isActive ? 'active' : 'inactive')

  return (
    hasAvatarChanged ||
    hasNameChanged ||
    hasSurnameChanged ||
    hasSurname2Changed ||
    hasPhoneChanged ||
    hasRoleChanged ||
    hasStatusChanged
  )
})

onMounted(async () => {
  if (roles.value.length === 0) {
    await fetchRoles()
  }
})
</script>
