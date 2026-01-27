<template>
  <UModal v-model:open="open" title="Modal with title">
    <template #body> </template>
  </UModal>
</template>

<script setup lang="ts">
const open = defineModel<boolean>()
</script>
