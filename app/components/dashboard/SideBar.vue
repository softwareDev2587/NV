<template>
  <UDashboardSidebar
    collapsible
    :ui="{ footer: 'border-t border-default', root: 'min-h-[calc(100vh-48px)]' }"
  >
    <template #default="{ collapsed }">
      <UNavigationMenu :collapsed="collapsed" :items="items[0]" orientation="vertical" />
      <UNavigationMenu
        :collapsed="collapsed"
        :items="items[1]"
        orientation="vertical"
        class="mt-auto"
      />
    </template>

    <template #footer="{ collapsed }">
      <UButton
        :avatar="{
          src: user?.avatar ?? undefined
        }"
        :label="collapsed ? undefined : user?.name"
        color="neutral"
        variant="ghost"
        class="w-full"
        :block="collapsed"
      />
    </template>
  </UDashboardSidebar>
</template>

<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
const { user, logout } = useAuth()

const items: NavigationMenuItem[][] = [
  [
    {
      label: $t('sideBar.users'),
      icon: 'i-lucide-users',
      to: '/users'
    }
  ]
]
</script>
