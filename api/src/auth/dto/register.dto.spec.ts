import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from './register.dto';

const make = (overrides: Record<string, unknown> = {}) =>
  plainToInstance(RegisterDto, {
    email: 'asha@example.com',
    password: 'Secret#123',
    name: 'Asha',
    ...overrides,
  });

const failedFields = async (dto: RegisterDto) =>
  (await validate(dto)).map((e) => e.property);

describe('RegisterDto', () => {
  it('accepts valid input without a phone number', async () => {
    expect(await validate(make())).toHaveLength(0);
  });

  it('rejects an invalid email', async () => {
    expect(await failedFields(make({ email: 'not-an-email' }))).toContain('email');
  });

  it('rejects a password shorter than 8 characters', async () => {
    expect(await failedFields(make({ password: 'short' }))).toContain('password');
  });

  it('rejects a phone that is not a 10 digit Indian mobile number', async () => {
    expect(await failedFields(make({ phone: '12345' }))).toContain('phone');
  });
});