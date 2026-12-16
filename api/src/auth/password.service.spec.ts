import { PasswordService } from './password.service';

describe('PasswordService', () => {
  const service = new PasswordService();

  it('does not store the plain password', async () => {
    const hash = await service.hash('Secret#123');
    expect(hash).not.toContain('Secret#123');
  });

  it('accepts the right password', async () => {
    const hash = await service.hash('Secret#123');
    expect(await service.verify('Secret#123', hash)).toBe(true);
  });

  it('rejects a wrong password', async () => {
    const hash = await service.hash('Secret#123');
    expect(await service.verify('secret#123', hash)).toBe(false);
  });

  it('gives a different hash each time for the same password', async () => {
    const a = await service.hash('Secret#123');
    const b = await service.hash('Secret#123');
    expect(a).not.toBe(b);
  });

  it('rejects a malformed stored value', async () => {
    expect(await service.verify('Secret#123', 'not-a-hash')).toBe(false);
  });
});