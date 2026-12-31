import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot,CanActivateFn,Router,RouterStateSnapshot,UrlTree,provideRouter,} from '@angular/router';
import { Role } from './auth.models';
import { authGuard, guestGuard, roleGuard } from './auth.guards';
import { SESSION_KEY } from './auth.service';

function setup(role: Role | null) {
  localStorage.clear();
  if (role) {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        accessToken: 'a',
        refreshToken: 'r',
        user: { id: 1, email: 'asha@example.com', name: 'Asha', role },
      }),
    );
  }
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  const router = TestBed.inject(Router);
  const run = (guard: CanActivateFn, url = '/trips') =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );
  const redirect = (value: unknown) => router.serializeUrl(value as UrlTree);
  return { run, redirect };
}

describe('authGuard', () => {
  it('sends a logged-out visitor to login, remembering the page they wanted', () => {
    const { run, redirect } = setup(null);
    expect(redirect(run(authGuard))).toBe('/login?returnUrl=%2Ftrips');
  });

  it('lets a logged-in user through', () => {
    expect(setup('CUSTOMER').run(authGuard)).toBe(true);
  });
});

describe('guestGuard', () => {
  it('sends a logged-in user home', () => {
    const { run, redirect } = setup('CUSTOMER');
    expect(redirect(run(guestGuard))).toBe('/');
  });

  it('lets a logged-out visitor see the page', () => {
    expect(setup(null).run(guestGuard)).toBe(true);
  });
});

describe('roleGuard', () => {
  it('lets an operator into operator pages', () => {
    expect(setup('OPERATOR').run(roleGuard('OPERATOR', 'ADMIN'))).toBe(true);
  });

  it('keeps a customer out of operator pages', () => {
    const { run, redirect } = setup('CUSTOMER');
    expect(redirect(run(roleGuard('OPERATOR', 'ADMIN')))).toBe('/');
  });

  it('sends a logged-out visitor to login', () => {
    const { run, redirect } = setup(null);
    expect(redirect(run(roleGuard('ADMIN'), '/operator'))).toBe(
      '/login?returnUrl=%2Foperator',
    );
  });
});