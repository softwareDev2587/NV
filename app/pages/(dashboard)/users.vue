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
        <UsersTable
          :users="users"
          :loading="loading"
          :page="page"
          :limit="limit"
          :total="total"
          @update:page="
            (p) => {
              page = p
              fetchUsers()
            }
          "
          @edit:user="console.log('Edit user', $event)"
          @edit:password="
            (user) => {
              selectedUserId = user.id
              editPasswordModalIsOpen = true
            }
          "
        />
      </template>
    </UDashboardPanel>
    <UsersAddModal v-model="addUserModalIsOpen" @success="fetchUsers" />
    <UsersEditPasswordModal
      v-if="selectedUserId"
      :userId="selectedUserId"
      v-model="editPasswordModalIsOpen"
    />
    <UsersEditUserModal />
  </div>
</template>

<script setup lang="ts">
const addUserModalIsOpen = ref(false)
const editPasswordModalIsOpen = ref(false)
const selectedUserId = ref<string | null>(null)

const { users, fetchUsers, loading, totalUsersByRole, page, limit, total } = useUsers()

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
