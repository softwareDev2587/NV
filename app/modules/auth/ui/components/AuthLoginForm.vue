<template>
  <UCard class="w-100 mx-4" as="article">
    <template #header>
      <figure class="flex items-center justify-center">
        <CompanyLogo />
      </figure>
    </template>
    <UForm :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
      <UFormField :label="$t('auth.login.email')" name="email">
        <UInput v-model="state.email" class="w-full" :disabled="loading" />
      </UFormField>

      <UFormField :label="$t('auth.login.password')" name="password">
        <UInput v-model="state.password" class="w-full" type="password" :disabled="loading" />
      </UFormField>
      <div class="flex justify-end">
        <UButton size="lg" type="submit" :loading="loading">
          {{ $t('auth.login.submitCta') }}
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
  email: z.email($t('validation.email')),
  password: z.string($t('validation.required')).min(6, $t('validation.passwordMinLength'))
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
