<template>
  <!-- TODO: Change this  -->
  <NuxtImg v-if="isDark" class="w-auto h-6 object-contain" src="/company-logo-negative.png" />
  <NuxtImg v-else class="w-auto h-6 object-contain" src="/company-logo.png" />
</template>

<script lang="ts" setup>
const colorMode = useColorMode()

const isDark = computed({
  get() {
    return colorMode.value === 'dark'
  },
  set(_isDark) {
    colorMode.preference = _isDark ? 'dark' : 'light'
  }
})
</script>
