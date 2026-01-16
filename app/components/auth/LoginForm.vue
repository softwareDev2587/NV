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
      <div class="flex justify-between items-center">
        <NuxtLink to="/recover" class="text-cosec-300 text-xs">
          {{ $t('components.loginForm.resetPasswordCta') }}
        </NuxtLink>
        <UButton size="lg" type="submit" :loading="loading">
          {{ $t('components.loginForm.submitCta') }}
        </UButton>
      </div>
    </UForm>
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
  await login({
    username: event.data.email,
    password: event.data.password
  })
}
</script>
