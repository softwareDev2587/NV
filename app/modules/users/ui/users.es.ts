export default {
  usersPage: {
    title: 'Usuarios',
    subtitle: 'Gestión de usuarios',
    addUser: 'Agregar usuario'
  },
  createUser: {
    title: 'Crear nuevo usuario',
    form: {
      name: 'Nombre',
      surname: 'Primer apellido',
      surname2: 'Segundo apellido',
      email: 'Correo electrónico',
      password: 'Contraseña',
      phone: 'Teléfono',
      role: 'Rol',
      status: 'Estado',
      avatar: 'Avatar',
      submitCta: 'Crear',
      cancelCta: 'Cancelar'
    }
  },
  changePassword: {
    title: 'Cambiar contraseña',
    form: {
      newPassword: 'Nueva contraseña',
      submitCta: 'Cambiar',
      cancelCta: 'Cancelar'
    },
    success: 'Contraseña actualizada correctamente'
  },
  editUser: {
    title: 'Editar usuario',
    form: {
      submitCta: 'Actualizar',
      cancelCta: 'Cancelar'
    },
    success: 'Usuario actualizado correctamente'
  },
  usersKpis: {
    all: 'Total',
    active: 'Activos',
    admin: 'Administradores',
    commercial: 'Comerciales'
  },
  userRoles: {
    admin: 'Administrador',
    commercial: 'Comercial',
    coordinator: 'Coordinador',
    read_only: 'Solo lectura'
  },
  usersTable: {
    editUser: 'Editar a {name}',
    editPassword: 'Cambiar la contraseña de {name}',
    fullName: 'Nombre',
    email: 'Email',
    role: 'Rol',
    status: 'Estado',
    phone: 'Teléfono',
    createdAt: 'Fecha de alta',
    lastInteraction: 'Último acceso',
    actions: 'Acciones',
    activeState: {
      active: 'Activo',
      inactive: 'Inactivo'
    },
    filters: {
      searchPlaceholder: 'Buscar usuarios...',
      allRoles: 'Roles',
      allStatuses: 'Estados'
    }
  }
}
