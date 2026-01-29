<template>
  <div class="w-full overflow-y-auto">
    <UDashboardPanel>
      <template #header>
        <DashboardSubMenu :title="t('usersPage.subtitle')">
          <template #right>
            <UButton
              color="primary"
              size="sm"
              :label="t('usersPage.addUser')"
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
          :roles="roles"
          v-model:q="q"
          v-model:roleFilter="roleFilter"
          v-model:statusFilter="statusFilter"
          @update:page="
            (p) => {
              page = p
              fetchUsers()
            }
          "
          @edit:user="
            (user) => {
              selectedUser = user
              editUserModalIsOpen = true
            }
          "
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
    <UsersEditUserModal
      v-bind:user="selectedUser"
      v-model="editUserModalIsOpen"
      @success="fetchUsers"
    />
  </div>
</template>

<script setup lang="ts">
import type { User } from '~/modules/users/domain'

definePageMeta({
  layout: 'dashboard',
  middleware: ['role'],
  allowedRoles: ['admin']
})

const { t } = useI18n()
const { isAdmin } = useAuth()

useHead({
  title: t('usersPage.title')
})

const addUserModalIsOpen = ref(false)
const editPasswordModalIsOpen = ref(false)
const editUserModalIsOpen = ref(false)
const selectedUserId = ref<string | null>(null)
const selectedUser = ref<User | null>(null)

const {
  users,
  fetchUsers,
  loading,
  totalUsersByRole,
  page,
  limit,
  total,
  q,
  roleFilter,
  statusFilter,
  roles,
  fetchRoles
} = useUsers()

onMounted(async () => {
  await Promise.all([fetchUsers(), fetchRoles()])
})
</script>
