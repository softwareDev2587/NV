<template>
  <div>
    <header
      class="h-12 fixed items-center top-0 right-0 left-0 px-4 flex justify-between border-default border-b"
    >
      <div class="flex items-center gap-4">
        <UButton icon="i-lucide-menu" color="neutral" variant="ghost" @click="toggleSidebar" />
        <CompanyLogo />
      </div>
      <UColorModeSwitch size="sm" />
    </header>

    <UDashboardGroup class="mt-12">
      <DashboardSideBar v-model:collapsed="collapsed" v-model:open="mobileOpen" />
      <slot />
    </UDashboardGroup>
  </div>
</template>

<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'

const collapsed = ref(false)
const mobileOpen = ref(false)
const isDesktop = useMediaQuery('(min-width: 1024px)')

function toggleSidebar() {
  if (!isDesktop.value) {
    mobileOpen.value = !mobileOpen.value
  } else {
    collapsed.value = !collapsed.value
  }
}
</script>
