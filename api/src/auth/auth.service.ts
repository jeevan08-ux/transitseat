import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { PasswordService } from './password.service';
import { Role } from './roles.decorator';
import { TokenPayload, TokenService } from './token.service';
import { StoredUser, UserStore } from './user-store';

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: { id: number; email: string; name: string; role: Role };
}

function fingerprint(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UserStore,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const email = dto.email.trim().toLowerCase();
    if (await this.users.findByEmail(email)) {
      throw new ConflictException('Email is already registered');
    }
    const user = await this.users.create({
      email,
      passwordHash: await this.passwords.hash(dto.password),
      name: dto.name.trim(),
      phone: dto.phone,
    });
    return this.issue(user);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.users.findByEmail(dto.email.trim().toLowerCase());
    const passwordOk = user
      ? await this.passwords.verify(dto.password, user.passwordHash)
      : false;
    if (!user || !passwordOk) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issue(user);
  }

  async refresh(refreshToken: string): Promise<AuthResult> {
    let payload: TokenPayload;
    try {
      payload = await this.tokens.verifyRefresh(refreshToken);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const user = await this.users.findById(payload.sub);
    if (!user || user.refreshTokenHash !== fingerprint(refreshToken)) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    return this.issue(user);
  }

  async logout(userId: number): Promise<void> {
    await this.users.setRefreshTokenHash(userId, null);
  }

  private async issue(user: StoredUser): Promise<AuthResult> {
    const payload: TokenPayload = { sub: user.id, role: user.role };
    const [accessToken, refreshToken] = await Promise.all([
      this.tokens.signAccess(payload),
      this.tokens.signRefresh(payload),
    ]);
    await this.users.setRefreshTokenHash(user.id, fingerprint(refreshToken));
    return {
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  }
}