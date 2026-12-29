import { NewUser, StoredUser, UserStore } from '../user-store';

export class InMemoryUserStore extends UserStore {
  private users: StoredUser[] = [];
  private nextId = 1;

  async findByEmail(email: string): Promise<StoredUser | null> {
    const user = this.users.find((u) => u.email === email);
    return user ? { ...user } : null;
  }

  async findById(id: number): Promise<StoredUser | null> {
    const user = this.users.find((u) => u.id === id);
    return user ? { ...user } : null;
  }

  async create(user: NewUser): Promise<StoredUser> {
    const stored: StoredUser = {
      id: this.nextId++,
      email: user.email,
      passwordHash: user.passwordHash,
      name: user.name,
      phone: user.phone ?? null,
      role: 'CUSTOMER',
      refreshTokenHash: null,
    };
    this.users.push(stored);
    return { ...stored };
  }

  async setRefreshTokenHash(userId: number, hash: string | null): Promise<void> {
    const user = this.users.find((u) => u.id === userId);
    if (user) user.refreshTokenHash = hash;
  }
}