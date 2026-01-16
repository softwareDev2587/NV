import type { UserDto } from "./userDto";

export type SessionDto = {
  user: UserDto;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}