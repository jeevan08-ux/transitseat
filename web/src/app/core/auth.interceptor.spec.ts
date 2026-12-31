import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from './api.service';
import { authInterceptor } from './auth.interceptor';
import { SESSION_KEY } from './auth.service';

const session = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  user: { id: 1, email: 'asha@example.com', name: 'Asha', role: 'CUSTOMER' },
};

function setup(loggedIn: boolean) {
  localStorage.clear();
  if (loggedIn) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  return {
    client: TestBed.inject(HttpClient),
    http: TestBed.inject(HttpTestingController),
  };
}

describe('authInterceptor', () => {
  it('adds the token to requests to our API', () => {
    const { client, http } = setup(true);
    client.get(`${API_URL}/trips`).subscribe();
    const req = http.expectOne(`${API_URL}/trips`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer access-1');
  });

  it('does not send the token to other sites', () => {
    const { client, http } = setup(true);
    client.get('https://other.example/data').subscribe();
    const req = http.expectOne('https://other.example/data');
    expect(req.request.headers.has('Authorization')).toBe(false);
  });

  it('sends no token when logged out', () => {
    const { client, http } = setup(false);
    client.get(`${API_URL}/trips`).subscribe();
    const req = http.expectOne(`${API_URL}/trips`);
    expect(req.request.headers.has('Authorization')).toBe(false);
  });
});