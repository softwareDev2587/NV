<template>
  <article class="w-full max-w-sm">
    <figure class="mb-10 lg:hidden">
      <CompanyLogo />
    </figure>
    <h1 class="mb-8 text-3xl font-bold tracking-tight text-highlighted">
      {{ $t('auth.login.title') }}
    </h1>
    <UForm :schema="schema" :state="state" class="space-y-5" @submit="onSubmit">
      <UFormField :label="$t('auth.login.email')" name="email">
        <UInput
          v-model="state.email"
          class="w-full"
          size="lg"
          type="email"
          autocomplete="username"
          :disabled="loading"
        />
      </UFormField>

      <UFormField :label="$t('auth.login.password')" name="password">
        <UInput
          v-model="state.password"
          class="w-full"
          size="lg"
          type="password"
          autocomplete="current-password"
          :disabled="loading"
        />
      </UFormField>

      <UButton block size="lg" type="submit" :loading="loading">
        {{ $t('auth.login.submitCta') }}
      </UButton>
    </UForm>
  </article>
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
