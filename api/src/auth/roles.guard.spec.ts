import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from './roles.decorator';
import { RolesGuard } from './roles.guard';

function contextWith(user?: { role: Role }): ExecutionContext {
  return {
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

function guardRequiring(roles?: Role[]): RolesGuard {
  const reflector = new Reflector();
  jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(roles);
  return new RolesGuard(reflector);
}

describe('RolesGuard', () => {
  it('allows any request when no role is required', () => {
    expect(guardRequiring(undefined).canActivate(contextWith())).toBe(true);
  });

  it('allows a user with a matching role', () => {
    const guard = guardRequiring(['OPERATOR', 'ADMIN']);
    expect(guard.canActivate(contextWith({ role: 'OPERATOR' }))).toBe(true);
  });

  it('blocks a customer from an operator endpoint', () => {
    const guard = guardRequiring(['OPERATOR', 'ADMIN']);
    expect(guard.canActivate(contextWith({ role: 'CUSTOMER' }))).toBe(false);
  });

  it('blocks a request that has no user', () => {
    expect(guardRequiring(['ADMIN']).canActivate(contextWith())).toBe(false);
  });
});