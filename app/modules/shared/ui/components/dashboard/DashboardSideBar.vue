<template>
  <UDashboardSidebar
    class="dashboard-sidebar"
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
      <UPopover mode="hover" :content="{ side: 'right' }">
        <UButton
          :avatar="{
            src: user?.avatar ?? '/generic-avatar.png'
          }"
          :label="collapsed ? undefined : user?.name"
          color="neutral"
          variant="ghost"
          class="w-full"
          :block="collapsed"
        />

        <template #content>
          <div class="p-2">
            <UButton
              :label="t('common.logout')"
              icon="i-lucide-log-out"
              variant="ghost"
              color="error"
              block
              @click="logout"
            />
          </div>
        </template>
      </UPopover>
    </template>
  </UDashboardSidebar>
</template>

<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
const { user, logout, isAdmin, isCommercial } = useAuth()
const { t } = useI18n()
const route = useRoute()

const items = computed<NavigationMenuItem[][]>(() => {
  const mainItems: NavigationMenuItem[] = [
    {
      label: t('sideBar.maps'),
      icon: 'i-lucide-map',
      to: '/maps'
    }
  ]

  if (isAdmin.value || isCommercial.value) {
    mainItems.splice(
      0,
      0,
      {
        label: t('sideBar.clients'),
        icon: 'i-lucide-building-2',
        to: '/clients'
      },
      {
        label: t('sideBar.products'),
        icon: 'i-lucide-package',
        to: '/products'
      },
      {
        label: t('sideBar.budget'),
        icon: 'i-lucide-file-text',
        to: '/budgets',
        active: route.path.startsWith('/budgets')
      },
      {
        label: t('sideBar.recommender'),
        icon: 'i-lucide-sparkles',
        to: '/recommender'
      }
    )
  }

  if (isAdmin.value || isCommercial.value) {
    mainItems.push({
      label: t('sideBar.commercialManagement'),
      icon: 'i-lucide-handshake',
      to: '/commercial-management'
    })
  }

  if (isAdmin.value || isCommercial.value) {
    mainItems.push({
      label: t('sideBar.incidents'),
      icon: 'i-lucide-circle-alert',
      to: '/incidents'
    })
  }

  if (isAdmin.value) {
    mainItems.push({
      label: t('sideBar.users'),
      icon: 'i-lucide-users',
      to: '/users'
    })
  }

  return [mainItems]
})
</script>
