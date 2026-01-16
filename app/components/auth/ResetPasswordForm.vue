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

const schema = z.object({
  email: z.email($t('components.loginForm.rules.email.email'))
})

type FormSchema = z.output<typeof schema>

const state = reactive<Partial<FormSchema>>({
  email: undefined
})

const loading = ref(false)

const { login } = useAuth()

async function onSubmit(event: FormSubmitEvent<FormSchema>) {
  loading.value = true
  try {
  } catch (error) {
    // Error is handled in useAuth composable
    console.error('Login error:', error)
  } finally {
    loading.value = false
  }
}
</script>
