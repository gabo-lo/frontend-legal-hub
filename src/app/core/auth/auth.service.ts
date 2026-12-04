import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { API_URL } from '@core/api/api.config';
import { LoginRequest, LoginResponse, MeResponse } from './auth.model';

const TOKEN_KEY = 'legalhub.accessToken';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenState = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly userState = signal<MeResponse | null>(null);

  readonly token = this.tokenState.asReadonly();
  readonly user = this.userState.asReadonly();
  readonly isLoggedIn = computed(() => !!this.tokenState());

  login(request: LoginRequest) {
    return this.http.post<LoginResponse>(`${API_URL}/auth/login`, request).pipe(
      tap((response) => {
        localStorage.setItem(TOKEN_KEY, response.accessToken);
        this.tokenState.set(response.accessToken);
        this.userState.set({ username: response.username, role: response.role });
      }),
    );
  }

  loadMe() {
    return this.http
      .get<MeResponse>(`${API_URL}/auth/me`)
      .pipe(tap((me) => this.userState.set(me)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.tokenState.set(null);
    this.userState.set(null);
  }
}
