export type UserDto = {
  id: string;
  email: string;
  name: string;
  surname: string;
  surname2: string | null;
  avatar: string | null;
  role: UserRoleDto;
  identityDocument: {
    type: string;
    number: string;
  } | null;
}

type UserRoleDto = 'admin' | 'commercial' | 'coordinator' | 'read_only'