import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role } from './roles.decorator';
import { randomUUID } from 'crypto';

export interface TokenPayload {
  sub: number;
  role: Role;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  signAccess(payload: TokenPayload): Promise<string> {
    return this.jwt.signAsync(payload, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: '15m',
    });
  }

  signRefresh(payload: TokenPayload): Promise<string> {
  return this.jwt.signAsync(payload, {
    secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
    expiresIn: '7d',
    jwtid: randomUUID(),
  });
}

  verifyAccess(token: string): Promise<TokenPayload> {
    return this.jwt.verifyAsync<TokenPayload>(token, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  verifyRefresh(token: string): Promise<TokenPayload> {
    return this.jwt.verifyAsync<TokenPayload>(token, {
      secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
    });
  }
}