import type { Users, UserRole } from '../../domain'
import { usersRepository, type UsersQuery } from '../../infra'
import type {
  CreateUserCommand,
  UsersChangePasswordCommand,
  UsersUpdateUserCommand
} from '../../infra/command'
import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'

export const useUsers = () => {
  const toast = useToast()
  const { t } = useI18n()
  const users = ref<Users['users']>([])
  const totalUsersByRole = ref<Users['totalByRole']>({
    all: 0,
    active: 0,
    admin: 0,
    commercial: 0,
    coordinator: 0,
    read_only: 0
  })
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const loading = ref(false)
  const q = ref('')
  const roleFilter = ref<UserRole | 'all'>('all')
  const statusFilter = ref<'active' | 'inactive' | 'all'>('all')
  const repository = usersRepository()
  const { showError } = useErrorToast()

  const fetchUsers = async (query?: Partial<UsersQuery>) => {
    loading.value = true
    try {
      const response = await repository.getUsers({
        page: page.value,
        limit: limit.value,
        name: q.value || undefined,
        role: roleFilter.value === 'all' ? undefined : roleFilter.value,
        status: statusFilter.value === 'all' ? undefined : statusFilter.value,
        ...query
      })

      totalUsersByRole.value = response.totalByRole
      users.value = response.users
      total.value = response.pagination.total
      page.value = response.pagination.page
      limit.value = response.pagination.limit
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    } finally {
      loading.value = false
    }
  }

  const roles = ref<UserRole[]>([])
  const fetchRoles = async () => {
    loading.value = true
    try {
      const response = await repository.getRoles()
      roles.value = response
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    } finally {
      loading.value = false
    }
  }

  const createUser = async (command: CreateUserCommand) => {
    loading.value = true
    try {
      await repository.createUser(command)
      await fetchUsers()
      return true
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
      return false
    } finally {
      loading.value = false
    }
  }

  const changePassword = async (userId: string, command: UsersChangePasswordCommand) => {
    loading.value = true
    try {
      await repository.changePassword(userId, command)
      toast.add({
        title: t('changePassword.success'),
        color: 'success'
      })
      return true
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
      return false
    } finally {
      loading.value = false
    }
  }

  const updateUser = async (userId: string, command: UsersUpdateUserCommand) => {
    loading.value = true
    try {
      await repository.updateUser(userId, command)
      toast.add({
        title: t('editUser.success'),
        color: 'success'
      })
      await fetchUsers()
      return true
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
      return false
    } finally {
      loading.value = false
    }
  }

  let searchTimeout: NodeJS.Timeout
  watch(q, () => {
    clearTimeout(searchTimeout)
    searchTimeout = setTimeout(() => {
      page.value = 1
      fetchUsers()
    }, 300)
  })

  watch([roleFilter, statusFilter], () => {
    page.value = 1
    fetchUsers()
  })

  return {
    users,
    roles,
    total,
    page,
    limit,
    loading,
    q,
    roleFilter,
    statusFilter,
    totalUsersByRole,
    fetchUsers,
    fetchRoles,
    createUser,
    changePassword,
    updateUser
  }
}
