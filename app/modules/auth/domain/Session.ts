import type { SessionDto } from "../infra";
import { buildUser, type User } from "./User";

export type Session = {
  user: User;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

export const buildSession = (sessionDto: SessionDto): Session => {
  return {
    user: buildUser(sessionDto.user),
    tokens: {
      accessToken: sessionDto.tokens.accessToken,
      refreshToken: sessionDto.tokens.refreshToken,
    },
  }
}