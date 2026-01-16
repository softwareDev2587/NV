<template>
  <UCard class="w-100 mx-4" as="article">
    <template #header>
      <figure class="flex items-center justify-center">
        <CompanyLogo />
      </figure>
    </template>
    <UForm :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
      <UFormField :label="$t('components.loginForm.email')" name="email">
        <UInput class="w-full" v-model="state.email" :disabled="loading" />
      </UFormField>

      <UFormField :label="$t('components.loginForm.password')" name="password">
        <UInput class="w-full" v-model="state.password" type="password" :disabled="loading" />
      </UFormField>
      <div class="flex justify-end">
        <UButton size="lg" type="submit" :loading="loading">
          {{ loading ? 'Iniciando sesión...' : 'Iniciar sesión' }}
        </UButton>
      </div>
    </UForm>
    <!-- <template #footer> </template> -->
  </UCard>
</template>

<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
const { login, loading } = useAuth()

const schema = z.object({
  email: z.email($t('components.loginForm.rules.email.email')),
  password: z
    .string($t('components.loginForm.rules.password.required'))
    .min(6, $t('components.loginForm.rules.password.min'))
})

type FormSchema = z.output<typeof schema>

const state = reactive<Partial<FormSchema>>({
  email: undefined,
  password: undefined
})

async function onSubmit(event: FormSubmitEvent<FormSchema>) {
  try {
    await login({
      username: event.data.email,
      password: event.data.password
    })
  } catch (error) {
    // Error is handled in useAuth composable
    console.error('Login error:', error)
  }
}
</script>
