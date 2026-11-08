<!-- La raíz no tiene contenido: lleva a la primera página disponible según el rol -->
<template>
  <div />
</template>

<script lang="ts" setup>
import { getHomePath } from '~/modules/auth/domain'

definePageMeta({
  layout: 'dashboard',
  middleware: () => {
    const { user } = useUserSession()
    return navigateTo(getHomePath(user.value?.role), { replace: true })
  }
})
</script>
