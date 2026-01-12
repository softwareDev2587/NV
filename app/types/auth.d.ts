export interface User {
    id: string
    email: string
    name: string
}

export interface AuthResponse {
    user: User
    accessToken: string
    refreshToken: string
}

export interface LoginRequest {
    email: string
    password: string
}

declare module '#auth-utils' {
    interface User {
        id: string
        email: string
        name: string
    }

    interface UserSession {
        user: User
        accessToken: string
        refreshToken: string
        loggedInAt: number
    }
}

export { }
