<template>
  <UDashboardToolbar class="flex justify-between w-full sticky top-0 z-10 bg-default">
    <div class="flex items-center gap-2">
      <slot name="left" />
      <h5 class="font-bold">{{ title }}</h5>
    </div>
    <div>
      <slot name="right" />
    </div>
  </UDashboardToolbar>
</template>

<script lang="ts" setup>
interface Props {
  title: string
}

const { title } = defineProps<Props>()
</script>
