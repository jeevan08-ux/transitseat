import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { PasswordService } from './password.service';
import { InMemoryUserStore } from './testing/in-memory-user-store';
import { TokenService } from './token.service';

const secrets: Record<string, string> = {
  JWT_ACCESS_SECRET: 'test-access-secret',
  JWT_REFRESH_SECRET: 'test-refresh-secret',
};
const config = {
  getOrThrow: (key: string) => secrets[key],
} as unknown as ConfigService;

function setup() {
  const store = new InMemoryUserStore();
  const service = new AuthService(
    store,
    new PasswordService(),
    new TokenService(new JwtService(), config),
  );
  return { store, service };
}

const dto = { email: 'Asha@Example.com', password: 'Secret#123', name: ' Asha ' };

describe('AuthService', () => {
  it('registers a user and returns tokens without any password data', async () => {
    const { service, store } = setup();
    const result = await service.register(dto);
    expect(result.user).toEqual({
      id: 1,
      email: 'asha@example.com',
      name: 'Asha',
      role: 'CUSTOMER',
    });
    const stored = await store.findByEmail('asha@example.com');
    expect(JSON.stringify(result)).not.toContain(stored!.passwordHash);
    expect(stored!.passwordHash).not.toContain('Secret#123');
  });

  it('rejects a second registration with the same email in any letter case', async () => {
    const { service } = setup();
    await service.register(dto);
    await expect(
      service.register({ ...dto, email: 'ASHA@example.com' }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in with the right password, ignoring email letter case', async () => {
    const { service } = setup();
    await service.register(dto);
    const result = await service.login({
      email: 'ASHA@EXAMPLE.COM',
      password: 'Secret#123',
    });
    expect(result.user.id).toBe(1);
    expect(result.accessToken).toBeTruthy();
  });

  it('rejects a wrong password', async () => {
    const { service } = setup();
    await service.register(dto);
    await expect(
      service.login({ email: 'asha@example.com', password: 'wrong-pass' }),
    ).rejects.toThrow('Invalid email or password');
  });

  it('gives the same error for an unknown email', async () => {
    const { service } = setup();
    await expect(
      service.login({ email: 'nobody@example.com', password: 'Secret#123' }),
    ).rejects.toThrow('Invalid email or password');
  });

  it('rotates the refresh token and rejects the old one', async () => {
    const { service } = setup();
    const first = await service.register(dto);
    const second = await service.refresh(first.refreshToken);
    expect(second.refreshToken).not.toBe(first.refreshToken);
    await expect(service.refresh(first.refreshToken)).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(service.refresh(second.refreshToken)).resolves.toBeDefined();
  });

  it('does not accept an access token as a refresh token', async () => {
    const { service } = setup();
    const result = await service.register(dto);
    await expect(service.refresh(result.accessToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects the refresh token after logout', async () => {
    const { service } = setup();
    const result = await service.register(dto);
    await service.logout(result.user.id);
    await expect(service.refresh(result.refreshToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});