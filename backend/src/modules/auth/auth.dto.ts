export const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  avatarColor: true,
  avatarUrl: true,
  createdAt: true,
} as const;

export interface PublicUserDTO {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  avatarUrl: string | null;
  createdAt: Date;
}

export interface AuthResponseDTO {
  token: string;
  user: PublicUserDTO;
}

export function toPublicUser(user: {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  avatarUrl?: string | null;
  createdAt: Date;
}): PublicUserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarColor: user.avatarColor,
    avatarUrl: user.avatarUrl ?? null,
    createdAt: user.createdAt,
  };
}
