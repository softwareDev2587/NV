# Contexto para Agentes AI: Estructura Modular DDD

Este documento describe la arquitectura modular basada en **Domain-Driven Design (DDD)** simplificado que rige el proyecto. Utiliza este contexto como la "fuente de la verdad" para generar, refactorizar o analizar código.

La arquitectura se divide estrictamente en 3 capas por módulo: **Domain**, **Infra** y **UI**.

## Estructura de Directorios

Cada funcionalidad principal reside en `app/modules/[nombre-modulo]` y sigue esta estructura jerárquica:

```
app/modules/[nombre-modulo]/
├── domain/                  # 1. Pura lógica de negocio, tipos limpios y mappers. Indep. del framework.
│   ├── [Entidad].ts         # Tipo/Clase de dominio + Función constructora (Mapper)
│   └── index.ts             # Barrel file
├── infra/                   # 2. Comunicación externa (API), DTOs y Repositorios.
│   ├── dto/                 # Interfaces exactas de respuestas API (Backend mirror)
│   ├── command/             # Interfaces para payloads de escritura (POST/PUT/PATCH)
│   ├── queries/             # Interfaces para parámetros de lectura (GET params)
│   ├── [nombre]ApiPaths.ts  # Constantes con endpoints de API
│   ├── [nombre]Repository.ts# Implementación de llamadas HTTP -> Retorna Entidades de Dominio
│   └── index.ts             # Barrel file
└── ui/                      # 3. Capa de Presentación (Vue/Nuxt)
    ├── components/          # Componentes Vue tontos o inteligentes
    ├── composables/         # Lógica de estado UI, llamadas al repo y gestión de errores
    ├── [nombre].es.ts       # Archivo de internacionalización/textos (i18n)
    └── index.ts             # (Opcional) Exportaciones públicas del módulo
```

---

## Patrones de Implementación

### 1. Capa de Dominio (`domain/`)

Define "qué es" el dato en nuestra aplicación. **NO** debe tener dependencias de Nuxt ni de la API externa directamente, salvo para importar tipos DTO si es necesario para el mapper.

**Archivo: `domain/User.ts`**

```typescript
import type { UserDto } from '../infra'

// Tipo Limpio: Lo que la UI y la app consumen.
export type User = {
  id: string
  fullName: string // Propiedades computadas/formateadas listas para usar
  email: string
  // ...
}

// Mapper (Factory Function): Transforma DTO (sucio/externo) -> Domain (limpio/interno)
export const buildUser = (userDto: UserDto): User => {
  return {
    id: userDto.id,
    fullName: `${userDto.name} ${userDto.surname}`, // Lógica de transformación aquí
    email: userDto.email
    // Manejo de nulls/undefineds seguros
  }
}
```

### 2. Capa de Infraestructura (`infra/`)

Gestiona el "cómo" se obtienen los datos. Aísla la API del resto de la app.

**Archivo: `infra/[nombre]ApiPaths.ts`**

```typescript
export const AUTH_API_PATHS = Object.freeze({
  login: '/user/auth/login',
  me: '/user/profile'
})
```

**Archivo: `infra/[nombre]Repository.ts`**
Debe ser una función (`factory`) que usa composables de Nuxt (`useNuxtApp` para `$api`).
**REGLA DE ORO:** El repositorio SIEMPRE retorna entidades de **Dominio**, NUNCA DTOs puros.

```typescript
import { buildUser, type User } from '../domain'
import { AUTH_API_PATHS } from './authApiPaths'

export const authRepository = () => {
  const { $api } = useNuxtApp()

  return {
    // Recibe Commands/Types primitivos, retorna Promesa de Entidad de Dominio
    login: async (payload: LoginCommand): Promise<Session> => {
      const response = await $api<SessionDto>(AUTH_API_PATHS.login, {
        method: 'POST',
        body: payload
      })
      // Mapeo inmediato de DTO a Dominio
      return buildSession(response)
    },

    getProfile: async (): Promise<User> => {
      const response = await $api<UserDto>(AUTH_API_PATHS.me)
      return buildUser(response)
    }
  }
}
```

### 3. Capa de UI (`ui/`)

Contiene la interfaz y la lógica de estado local.

**Composables (`ui/composables/use[Nombre].ts`)**
Actúan como controladores. Conectan `infra` con `components`. Gestionan:

- Estado de carga (`loading`)
- Manejo de errores (`try/catch` + `useErrorToast`)
- Redirecciones (`useRouter`)
- Llamadas al repositorio

```typescript
import { authRepository } from '~/modules/auth/infra'

export const useAuth = () => {
  const loading = ref(false)
  const { showError } = useErrorToast()

  const login = async (credentials: LoginCommand) => {
    loading.value = true
    try {
      // Llamada al repositorio
      const session = await authRepository().login(credentials)
      // Lógica de éxito...
    } catch (err) {
      // Manejo centralizado de errores
      showError(err)
    } finally {
      loading.value = false
    }
  }

  return { login, loading }
}
```

**Componentes (`ui/components/`)**
Deben ser lo más declarativos posible, delegando lógica compleja a los composables.
Usan `zod` para validación de formularios si es necesario.

---

## Flujo de Trabajo para Nuevas Funcionalidades

1.  **Infra (DTOs)**: Define la interfaz de respuesta del backend en `infra/dto`.
2.  **Dominio**: Define el tipo ideal para la UI en `domain/` y crea la función `buildEntity` para transformar el DTO.
3.  **Infra (Repo)**: Crea/Actualiza el repositorio en `infra/` para llamar a la API y retornar el objeto de dominio mapeado.
4.  **UI (Composable)**: Crea un composable que consuma el repositorio y exponga estado reactivo.
5.  **UI (Component)**: Construye la vista consumiendo el composable.

**Nota:** Usa el módulo `auth` como referencia canónica si tienes dudas.
