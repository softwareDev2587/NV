<template>
  <UModal v-model:open="open" title="Modal with title">
    <UButton label="Open" color="neutral" variant="subtle" />

    <template #body> </template>
  </UModal>
</template>

<script setup lang="ts">
const open = defineModel<boolean>()
</script>
