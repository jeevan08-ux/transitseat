import { Role } from './roles.decorator';

export interface StoredUser {
  id: number;
  email: string;
  passwordHash: string;
  name: string;
  phone: string | null;
  role: Role;
  refreshTokenHash: string | null;
}

export interface NewUser {
  email: string;
  passwordHash: string;
  name: string;
  phone?: string;
}

export abstract class UserStore {
  abstract findByEmail(email: string): Promise<StoredUser | null>;
  abstract findById(id: number): Promise<StoredUser | null>;
  abstract create(user: NewUser): Promise<StoredUser>;
  abstract setRefreshTokenHash(userId: number, hash: string | null): Promise<void>;
}