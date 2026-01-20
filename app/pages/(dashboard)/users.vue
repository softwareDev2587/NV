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
        <UTable :data="data" class="flex-1" />
      </template>
    </UDashboardPanel>
    <UsersAddModal v-model="addUserModalIsOpen" />
  </div>
</template>

<script setup lang="ts">
const addUserModalIsOpen = ref(false)

definePageMeta({
  layout: 'dashboard'
})

useHead({
  title: $t('usersPage.title')
})

const data = ref([
  {
    id: '4600',
    date: '2024-03-11T15:30:00',
    status: 'paid',
    email: 'james.anderson@example.com',
    amount: 594
  },
  {
    id: '4599',
    date: '2024-03-11T10:10:00',
    status: 'failed',
    email: 'mia.white@example.com',
    amount: 276
  },
  {
    id: '4598',
    date: '2024-03-11T08:50:00',
    status: 'refunded',
    email: 'william.brown@example.com',
    amount: 315
  },
  {
    id: '4597',
    date: '2024-03-10T19:45:00',
    status: 'paid',
    email: 'emma.davis@example.com',
    amount: 529
  },
  {
    id: '4596',
    date: '2024-03-10T15:55:00',
    status: 'paid',
    email: 'ethan.harris@example.com',
    amount: 639
  }
])
</script>
