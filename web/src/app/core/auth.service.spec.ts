import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from './api.service';
import { AuthResult } from './auth.models';
import { AuthService, SESSION_KEY } from './auth.service';

const result: AuthResult = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  user: { id: 1, email: 'asha@example.com', name: 'Asha', role: 'CUSTOMER' },
};
const credentials = { email: 'asha@example.com', password: 'Secret#123' };

function setup() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  return {
    auth: TestBed.inject(AuthService),
    http: TestBed.inject(HttpTestingController),
  };
}

describe('AuthService', () => {
  beforeEach(() => localStorage.clear());

  it('starts logged out', () => {
    const { auth } = setup();
    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.user()).toBeNull();
    expect(auth.accessToken).toBeNull();
  });

  it('logs in and keeps the session', () => {
    const { auth, http } = setup();
    auth.login(credentials).subscribe();
    http.expectOne(`${API_URL}/auth/login`).flush(result);
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.user()?.name).toBe('Asha');
    expect(auth.accessToken).toBe('access-1');
  });

  it('registers and keeps the session', () => {
    const { auth, http } = setup();
    auth.register({ ...credentials, name: 'Asha' }).subscribe();
    const req = http.expectOne(`${API_URL}/auth/register`);
    expect(req.request.body.name).toBe('Asha');
    req.flush(result);
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('restores the session after a page reload', () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(result));
    const { auth } = setup();
    expect(auth.user()?.email).toBe('asha@example.com');
  });

  it('ignores a damaged stored session', () => {
    localStorage.setItem(SESSION_KEY, '{not json');
    const { auth } = setup();
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('stays logged out when the server rejects the login', () => {
    const { auth, http } = setup();
    auth.login(credentials).subscribe({ error: () => undefined });
    http
      .expectOne(`${API_URL}/auth/login`)
      .flush({ message: 'Invalid email or password' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('logs out: tells the server and clears the session', () => {
    const { auth, http } = setup();
    auth.login(credentials).subscribe();
    http.expectOne(`${API_URL}/auth/login`).flush(result);
    auth.logout();
    http.expectOne(`${API_URL}/auth/logout`).flush({});
    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('checks roles', () => {
    const { auth, http } = setup();
    auth.login(credentials).subscribe();
    http.expectOne(`${API_URL}/auth/login`).flush(result);
    expect(auth.hasRole('CUSTOMER')).toBe(true);
    expect(auth.hasRole('OPERATOR', 'ADMIN')).toBe(false);
  });
});