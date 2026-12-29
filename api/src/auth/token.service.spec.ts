import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { TokenService } from './token.service';

const secrets: Record<string, string> = {
  JWT_ACCESS_SECRET: 'test-access-secret',
  JWT_REFRESH_SECRET: 'test-refresh-secret',
};
const config = {
  getOrThrow: (key: string) => secrets[key],
} as unknown as ConfigService;

const tokens = new TokenService(new JwtService(), config);

describe('TokenService', () => {
  it('signs and verifies an access token', async () => {
    const token = await tokens.signAccess({ sub: 7, role: 'CUSTOMER' });
    const payload = await tokens.verifyAccess(token);
    expect(payload.sub).toBe(7);
    expect(payload.role).toBe('CUSTOMER');
  });

  it('signs and verifies a refresh token', async () => {
    const token = await tokens.signRefresh({ sub: 7, role: 'OPERATOR' });
    const payload = await tokens.verifyRefresh(token);
    expect(payload.role).toBe('OPERATOR');
  });

  it('does not accept a refresh token as an access token', async () => {
    const token = await tokens.signRefresh({ sub: 7, role: 'CUSTOMER' });
    await expect(tokens.verifyAccess(token)).rejects.toThrow();
  });

  it('rejects a token whose payload was changed', async () => {
    const token = await tokens.signAccess({ sub: 7, role: 'CUSTOMER' });
    const [header, payload, signature] = token.split('.');
    const tampered = [header, payload + 'a', signature].join('.');
    await expect(tokens.verifyAccess(tampered)).rejects.toThrow();
  });

  it('gives every refresh token its own id', async () => {
    const a = await tokens.signRefresh({ sub: 7, role: 'CUSTOMER' });
    const b = await tokens.signRefresh({ sub: 7, role: 'CUSTOMER' });
    expect(a).not.toBe(b);
  });
});