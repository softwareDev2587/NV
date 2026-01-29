import type { UserRole } from "~/modules/users/domain/UserRole"

export default defineNuxtRouteMiddleware((to) => {
    const { hasRole, loggedIn } = useAuth()

    // If not logged in, auth.global middleware handles it
    if (!loggedIn.value) return

    const allowedRoles = to.meta.allowedRoles as UserRole[] | undefined

    if (allowedRoles && !hasRole(allowedRoles)) {
        return navigateTo('/')
    }
})
