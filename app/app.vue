<template>
  <UApp :toaster="{ duration: 1500 }">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>

<script setup lang="ts">
useHead({
  title: 'Nicolás y Valero'
})
</script>
