<template>
  <div class="flex items-center gap-2">
    <UInput
      v-model="inputSearch"
      icon="i-lucide-search"
      :placeholder="t('usersTable.filters.searchPlaceholder')"
      class="flex-1"
    />
    <USelect
      v-model="roleFilter"
      :items="roleOptions"
      :placeholder="t('usersTable.filters.allRoles')"
      value-key="value"
      class="w-48"
    />
    <USelect
      v-model="statusFilter"
      :items="statusOptions"
      :placeholder="t('usersTable.filters.allStatuses')"
      value-key="value"
      class="w-48"
    />
    <ClearFiltersButton :count="activeFilters" @click="clearFilters" />
  </div>

  <UTable size="sm" :loading="loading" :data="users" :columns="columns" class="w-full" />

  <TablePagination
    :page="page"
    :limit="limit"
    :total="total"
    @update:page="(p) => emit('update:page', p)"
    @update:limit="(l) => emit('update:limit', l)"
  />
</template>

<script setup lang="ts">
import { countActiveFilters } from '~/modules/shared/utils/filters'
import { h, resolveComponent, computed } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { User, UserRole } from '~/modules/users/domain'
import { formatDate } from '~/modules/shared/utils/date'

const props = defineProps<{
  users: User[]
  loading: boolean
  page: number
  limit: number
  total: number
  roles: UserRole[]
}>()

const inputSearch = defineModel<string>('q')
const roleFilter = defineModel<UserRole | 'all'>('roleFilter')
const statusFilter = defineModel<'active' | 'inactive' | 'all'>('statusFilter')

const emit = defineEmits<{
  (e: 'update:page' | 'update:limit', value: number): void
  (e: 'edit:user' | 'edit:password', user: User): void
}>()

const { t } = useI18n()

const activeFilters = computed(() =>
  countActiveFilters([inputSearch.value, roleFilter.value, statusFilter.value])
)

const clearFilters = () => {
  inputSearch.value = ''
  roleFilter.value = 'all'
  statusFilter.value = 'all'
}
const UBadge = resolveComponent('UBadge')
const UButton = resolveComponent('UButton')
const UAvatar = resolveComponent('UAvatar')

const roleOptions = computed(() => [
  { label: t('usersTable.filters.allRoles'), value: 'all' },
  ...props.roles.map((role) => ({
    label: t(`userRoles.${role}`),
    value: role
  }))
])

const statusOptions = computed(() => [
  { label: t('usersTable.filters.allStatuses'), value: 'all' },
  { label: t('usersTable.activeState.active'), value: 'active' },
  { label: t('usersTable.activeState.inactive'), value: 'inactive' }
])

const getRoleColor = (role: UserRole) => {
  const colors: Record<UserRole, string> = {
    admin: 'neutral',
    commercial: 'secondary',
    coordinator: 'warning',
    read_only: 'info'
  }
  return colors[role] || 'gray'
}

const columns = computed<TableColumn<User>[]>(() => [
  {
    accessorKey: 'fullName',
    header: t('usersTable.fullName'),
    cell: ({ row }) => {
      return h('div', { class: 'flex items-center gap-3' }, [
        h(UAvatar, {
          src: row.original.avatar || undefined,
          alt: row.original.fullName,
          imgClass: 'object-cover'
        }),
        h('span', { class: 'font-medium' }, row.original.fullName)
      ])
    }
  },
  {
    accessorKey: 'email',
    header: t('usersTable.email'),
    cell: ({ row }) => {
      const email = row.getValue('email') as string
      return h(
        'a',
        {
          href: `mailto:${email}`,
          class: 'hover:underline'
        },
        email
      )
    }
  },
  {
    accessorKey: 'role',
    header: t('usersTable.role'),
    cell: ({ row }) => {
      const role = row.getValue('role') as UserRole
      return h(UBadge, { color: getRoleColor(role), variant: 'subtle' }, () =>
        t(`userRoles.${role}`)
      )
    }
  },
  {
    accessorKey: 'isActive',
    header: t('usersTable.status'),
    cell: ({ row }) => {
      const isActive = row.getValue('isActive') as boolean
      return h(UBadge, { color: isActive ? 'success' : 'error', variant: 'subtle' }, () =>
        isActive ? t('usersTable.activeState.active') : t('usersTable.activeState.inactive')
      )
    }
  },
  {
    accessorKey: 'phoneNumber',
    header: t('usersTable.phone'),
    cell: ({ row }) => {
      const phoneNumber = row.getValue('phoneNumber') as string | null
      if (!phoneNumber) return h('span', '-')

      return h(
        'a',
        {
          href: `tel:${phoneNumber}`,
          class: 'hover:underline'
        },
        phoneNumber
      )
    }
  },
  {
    accessorKey: 'createdAt',
    header: t('usersTable.createdAt'),
    cell: ({ row }) => formatDate(row.getValue('createdAt'))
  },
  {
    accessorKey: 'lastInteraction',
    header: t('usersTable.lastInteraction'),
    cell: ({ row }) => formatDate(row.getValue('lastInteraction'))
  },
  {
    id: 'actions',
    header: t('usersTable.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex items-center gap-1' }, [
        h(UButton, {
          icon: 'i-lucide-pencil',
          size: 'md',
          'aria-label': t('usersTable.editUser', { name: row.original.fullName }),
          title: t('usersTable.editUser', { name: row.original.fullName }),
          color: 'neutral',
          variant: 'ghost',
          onClick: () => emit('edit:user', row.original)
        }),
        h(UButton, {
          icon: 'i-lucide-key-round',
          size: 'md',
          'aria-label': t('usersTable.editPassword', { name: row.original.fullName }),
          title: t('usersTable.editPassword', { name: row.original.fullName }),
          color: 'neutral',
          variant: 'ghost',
          onClick: () => emit('edit:password', row.original)
        })
      ])
    }
  }
])
</script>
