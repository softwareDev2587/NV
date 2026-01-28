import { usersRepository } from '../modules/users/infra'
import type { User } from '../modules/users/domain'
import type { UsersListQuery } from '../modules/users/infra/queries'

export const useUsers = () => {
    const users = ref<User[]>([])
    const total = ref(0)
    const page = ref(1)
    const limit = ref(10)
    const loading = ref(false)
    const repository = usersRepository()

    const fetchUsers = async (query?: Partial<UsersListQuery>) => {
        loading.value = true
        try {
            const response = await repository.list({
                page: page.value,
                limit: limit.value,
                ...query
            })
            users.value = response.items
            total.value = response.pagination.total
            page.value = response.pagination.page
            limit.value = response.pagination.limit
        } catch (error) {
            console.error('Failed to fetch users', error)
        } finally {
            loading.value = false
        }
    }

    return {
        users,
        total,
        page,
        limit,
        loading,
        fetchUsers
    }
}
