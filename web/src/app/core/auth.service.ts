import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { AuthResult, Role } from './auth.models';

export const SESSION_KEY = 'transitseat.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);
  private session = signal<AuthResult | null>(this.load());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);

  get accessToken(): string | null {
    return this.session()?.accessToken ?? null;
  }

  hasRole(...roles: Role[]): boolean {
    const user = this.user();
    return !!user && roles.includes(user.role);
  }

  register(body: {
    email: string;
    password: string;
    name: string;
    phone?: string;
  }): Observable<AuthResult> {
    return this.api
      .post<AuthResult>('/auth/register', body)
      .pipe(tap((result) => this.save(result)));
  }

  login(body: { email: string; password: string }): Observable<AuthResult> {
    return this.api
      .post<AuthResult>('/auth/login', body)
      .pipe(tap((result) => this.save(result)));
  }

  logout(): void {
    if (this.isLoggedIn()) {
      this.api.post('/auth/logout', {}).subscribe({ error: () => undefined });
    }
    this.session.set(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
    }
  }

  private save(result: AuthResult): void {
    this.session.set(result);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(result));
    } catch {
    }
  }

  private load(): AuthResult | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as AuthResult) : null;
    } catch {
      return null;
    }
  }
}