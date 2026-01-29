import type { UserRole } from "~/modules/users/domain/UserRole"

declare module '#app' {
    interface PageMeta {
        allowedRoles?: UserRole[]
    }
}

export { }
