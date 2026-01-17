<template>
  <UCard class="w-100 mx-4" as="article">
    <template #header>
      <figure class="flex items-center justify-center">
        <CompanyLogo />
      </figure>
    </template>
    <UForm :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
      <UFormField :label="$t('components.recoverPasswordForm.email')" name="email">
        <UInput class="w-full" v-model="state.email" :disabled="loading" />
      </UFormField>

      <div class="flex justify-between items-center">
        <NuxtLink to="/login" class="text-cosec-300 text-xs">
          {{ $t('components.recoverPasswordForm.goBackCta') }}
        </NuxtLink>
        <UButton size="lg" type="submit" :loading="loading">
          {{ $t('components.recoverPasswordForm.submitCta') }}
        </UButton>
      </div>
    </UForm>
  </UCard>
</template>

<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

const { recoverPassword, loading } = useAuth()

const schema = z.object({
  email: z.email($t('components.recoverPasswordForm.rules.email.email'))
})

type FormSchema = z.output<typeof schema>

const state = reactive<Partial<FormSchema>>({
  email: undefined
})

async function onSubmit(event: FormSubmitEvent<FormSchema>) {
  await recoverPassword(event.data)
}
</script>
