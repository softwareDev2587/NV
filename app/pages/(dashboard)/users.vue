<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="$t('usersPage.subtitle')">
          <template #right>
            <UButton
              color="primary"
              size="sm"
              :label="$t('usersPage.addUser')"
              @click="addUserModalIsOpen = true"
            />
          </template>
        </DashboardSubMenu>
      </template>
      <template #body>
        <UserKpiList :kpis="totalUsersByRole" class="mb-4" />
        <UTable :loading="loading" :data="users" class="flex-1" />
      </template>
    </UDashboardPanel>
    <UsersAddModal v-model="addUserModalIsOpen" />
  </div>
</template>

<script setup lang="ts">
const addUserModalIsOpen = ref(false)
const { users, fetchUsers, loading, totalUsersByRole } = useUsers()

onMounted(async () => {
  await fetchUsers()
})

definePageMeta({
  layout: 'dashboard'
})

useHead({
  title: $t('usersPage.title')
})
</script>
