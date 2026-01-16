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
        <UPageHero
          :title="'Nuxt ' + store.getCount + ' Template'"
          :description="`Bienvenido, ${user?.name || user?.email || 'Usuario'}!`"
        >
          <div class="flex flex-col items-center gap-4">
            <UButton @click="store.increment">Add</UButton>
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
          </div>
        </UPageHero>
      </template>
    </UDashboardPanel>
  </div>
</template>

<script lang="ts" setup>
definePageMeta({
  layout: 'dashboard'
})

const store = useTestStore()
const { user, logout } = useAuth()

console.log(user.value)

const handleLogout = async () => {
  await logout()
}
</script>
