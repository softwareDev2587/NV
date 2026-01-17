<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu title="Dashboard">
          <template #right>
            <UButton
              variant="outline"
              color="primary"
              icon="i-lucide-log-out"
              @click="handleLogout"
            >
              Cerrar sesión
            </UButton>
          </template>
        </DashboardSubMenu>
      </template>
      <template #body>
        <UCard v-if="user" class="w-full max-w-md">
          <template #header>
            <h3 class="text-lg font-semibold">Información de usuario</h3>
          </template>
          <div class="space-y-2">
            <p><strong>Email:</strong> {{ user.email }}</p>
            <p><strong>Nombre:</strong> {{ user.fullName }}</p>
            <p><strong>ID:</strong> {{ user.id }}</p>
          </div>
        </UCard>
      </template>
    </UDashboardPanel>
  </div>
</template>

<script lang="ts" setup>
definePageMeta({
  layout: 'dashboard'
})

const { user, logout } = useAuth()

const handleLogout = async () => {
  await logout()
}
</script>
