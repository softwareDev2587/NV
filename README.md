# Nuxt 4 Template

Una plantilla moderna y completa de Nuxt 4 con autenticación JWT, Nuxt UI, internacionalización y más. Ideal para iniciar proyectos empresariales con las mejores prácticas.

## ✨ Características

- ✅ **Nuxt 4** - Última versión con todas las características modernas
- ✅ **Autenticación JWT** - Sistema completo con backend externo usando `nuxt-auth-utils`
- ✅ **Nuxt UI** - Framework de componentes UI con Tailwind CSS 4
- ✅ **i18n** - Internacionalización con soporte multiidioma (Español por defecto)
- ✅ **Pinia** - Gestión de estado moderna y eficiente
- ✅ **TypeScript** - Tipado fuerte para mayor seguridad
- ✅ **ESLint + Prettier** - Linting y formateo de código configurado
- ✅ **Rutas Protegidas** - Middleware de autenticación global
- ✅ **API Plugin** - Inyección automática de tokens JWT
- ✅ **Layouts** - Dashboard y default layouts incluidos

## 🚀 Stack Tecnológico

### Core

- **Nuxt 4** - Framework Vue meta-framework
- **Vue 3** - Framework progresivo de JavaScript
- **TypeScript** - Superset tipado de JavaScript

### UI & Styling

- **Nuxt UI** - Biblioteca de componentes
- **Tailwind CSS 4** - Framework CSS utility-first
- **Nuxt Icon** - Iconos optimizados
- **Nuxt Image** - Optimización de imágenes

### Estado & Autenticación

- **Pinia** - Store pattern para Vue
- **nuxt-auth-utils** - Utilidades de autenticación para Nuxt

### Internacionalización

- **@nuxtjs/i18n** - Soporte multiidioma

### Desarrollo

- **ESLint** - Linter de JavaScript/TypeScript
- **Prettier** - Formateador de código
- **Zod** - Validación de esquemas TypeScript-first

## 📋 Requisitos Previos

- **Node.js** 18.x o superior
- **pnpm** 9.x o superior (recomendado)
- Backend externo para autenticación (ver [AUTH_README.md](./AUTH_README.md))

## 🔧 Instalación

### 1. Clonar el repositorio

```bash
git clone <tu-repositorio>
cd nuxt-4-template
```

### 2. Instalar dependencias

```bash
# Con pnpm (recomendado)
pnpm install

# O con npm
npm install

# O con yarn
yarn install
```

### 3. Configurar variables de entorno

Copia el archivo `.env.example` a `.env.local`:

```bash
cp .env.example .env.local
```

Edita `.env.local` con tus configuraciones:

```bash
# URL base de tu backend
NUXT_PUBLIC_API_BASE=https://tu-backend.com/api

# Password para encriptar sesiones (mínimo 32 caracteres)
NUXT_SESSION_PASSWORD=tu-secret-key-min-32-caracteres-muy-largo
```

> ⚠️ **Importante**: Para una configuración detallada del sistema de autenticación, consulta el archivo [AUTH_README.md](./AUTH_README.md)

### 4. Iniciar el servidor de desarrollo

```bash
pnpm dev
```

La aplicación estará disponible en `http://localhost:3000`

## 📁 Estructura del Proyecto

```
nuxt-4-template/
├── app/
│   ├── app.config.ts          # Configuración de la aplicación (colores, UI)
│   ├── app.vue                # Componente raíz de la aplicación
│   ├── assets/                # Assets estáticos (CSS, imágenes)
│   ├── components/
│   │   ├── auth/              # Componentes de autenticación
│   │   │   └── LoginForm.vue  # Formulario de login
│   │   ├── company/           # Componentes de empresa
│   │   │   └── Logo.client.vue # Logo (solo cliente)
│   │   └── dashboard/         # Componentes del dashboard
│   │       ├── SideBar.vue
│   │       └── SubMenu.vue
│   ├── composables/
│   │   └── useAuth.ts         # Composable de autenticación
│   ├── layouts/
│   │   ├── dashboard.vue      # Layout del dashboard
│   │   └── default.vue        # Layout por defecto
│   ├── middleware/
│   │   └── auth.global.ts     # Middleware global de autenticación
│   ├── pages/
│   │   ├── (auth)/
│   │   │   └── login.vue      # Página de login
│   │   └── (dashboard)/
│   │       └── index.vue      # Página principal del dashboard
│   ├── plugins/
│   │   └── api.ts             # Plugin API con inyección de tokens
│   ├── stores/
│   │   └── useTestStore.ts    # Store de ejemplo con Pinia
│   └── types/
│       ├── api.d.ts           # Tipos para la API
│       └── auth.d.ts          # Tipos de autenticación
├── server/
│   └── api/
│       ├── auth/
│       │   ├── logout.post.ts # Endpoint de logout
│       │   └── session.post.ts # Endpoint de sesión
│       └── fetch-me.get.ts    # Endpoint de ejemplo
├── i18n/
│   ├── index.ts               # Configuración de i18n
│   └── locales/
│       └── es.ts              # Traducciones en español
├── public/                    # Archivos públicos estáticos
├── nuxt.config.ts             # Configuración de Nuxt
├── tsconfig.json              # Configuración de TypeScript
├── eslint.config.mjs          # Configuración de ESLint
├── .prettierrc                # Configuración de Prettier
├── package.json               # Dependencias y scripts
├── AUTH_README.md             # Documentación detallada de autenticación
└── README.md                  # Este archivo
```

## 🎯 Scripts Disponibles

### Desarrollo

```bash
# Iniciar servidor de desarrollo
pnpm dev              # Con variables de .env.local

# Construir para producción
pnpm build

# Generar sitio estático
pnpm generate

# Vista previa de producción
pnpm preview
```

### Calidad de Código

```bash
# Ejecutar linter
pnpm lint

# Ejecutar linter y corregir automáticamente
pnpm lint:fix

# Revisar formato de código
pnpm format

# Formatear código automáticamente
pnpm format:fix
```

## 🔐 Autenticación

Este proyecto incluye un sistema completo de autenticación JWT con backend externo.

### Características principales:

- ✅ Login/Logout con backend externo
- ✅ Tokens JWT (access + refresh)
- ✅ Sesiones seguras con cookies HTTP-only encriptadas
- ✅ Middleware global de protección de rutas
- ✅ Plugin API con inyección automática de tokens
- ✅ Manejo automático de errores 401
- ✅ Composable `useAuth()` para acceso fácil

### Uso básico:

```typescript
// En cualquier componente o página
const { user, loggedIn, login, logout } = useAuth()

// Login
await login({ email: 'usuario@ejemplo.com', password: 'password' })

// Logout
await logout()

// Verificar autenticación
if (loggedIn.value) {
  console.log('Usuario autenticado:', user.value)
}
```

### Hacer peticiones a la API:

```typescript
const { $api } = useNuxtApp()

// El token se añade automáticamente
const data = await $api('/usuarios')
```

> 📖 **Documentación completa**: Ver [AUTH_README.md](./AUTH_README.md) para configuración detallada del backend, endpoints requeridos, personalización y más.

## 🎨 Personalización

### Colores del tema

Edita `app/app.config.ts` para cambiar los colores primarios y secundarios:

```typescript
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'tu-color-primario',
      secondary: 'tu-color-secundario'
    }
  }
})
```

### Agregar nuevos idiomas

1. Crea un nuevo archivo en `i18n/locales/` (ej: `en.ts`)
2. Agrega el locale en `i18n/index.ts`:

```typescript
export const i18n = {
  defaultLocale: 'es',
  locales: [
    {
      code: 'es',
      file: 'es.ts',
      name: 'Español',
      language: 'es-ES'
    },
    {
      code: 'en',
      file: 'en.ts',
      name: 'English',
      language: 'en-US'
    }
  ]
}
```

### Configurar la API base

La URL base de tu API se configura en `.env.local`:

```bash
NUXT_PUBLIC_API_BASE=https://tu-backend.com/api
```

Y se accede en el código mediante:

```typescript
const config = useRuntimeConfig()
const apiBase = config.public.apiBase
```

## 🚢 Deployment

### Variables de entorno requeridas

Asegúrate de configurar estas variables en tu servidor de producción:

```bash
NUXT_PUBLIC_API_BASE=https://tu-backend-produccion.com/api
NUXT_SESSION_PASSWORD=clave-secreta-muy-segura-min-32-caracteres
```

### Construcción

```bash
# Construir la aplicación
pnpm build

# Los archivos de producción estarán en .output/
```

### Proveedores soportados

Nuxt 4 soporta múltiples proveedores de hosting:

- Vercel
- Netlify
- Cloudflare Pages
- AWS
- Digital Ocean
- Y muchos más...

> 📚 Ver [documentación oficial de deployment de Nuxt](https://nuxt.com/docs/getting-started/deployment)

## 📝 Notas Importantes

- 🔒 **Seguridad**: Nunca commits el archivo `.env.local` ni compartas tus claves secretas
- 🔑 **Session Password**: Debe tener al menos 32 caracteres para producción
- 🌐 **HTTPS**: Requerido en producción para cookies seguras
- 📱 **Backend**: Este template requiere un backend externo para autenticación (ver AUTH_README.md)

## 🤝 Contribuir

Si deseas mejorar este template:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto es de código abierto y está disponible bajo la licencia MIT.

---

**Hecho con ❤️ usando Nuxt 4**
