import { Injectable, inject, signal, computed } from "@angular/core";
import { Apollo } from "apollo-angular";
import { firstValueFrom } from "rxjs";
import { GET_ME, LOGIN, REGISTER } from "../graphql/operations";
import type { AuthPayload, User } from "../models/store.models";

const TOKEN_KEY = "Ecommerce Ang_auth_token";

@Injectable({ providedIn: "root" })
export class AuthService {
  private readonly apollo = inject(Apollo);

  readonly user = signal<User | null>(null);
  readonly token = signal<string | null>(this.readToken());
  readonly loading = signal(false);

  readonly isAuthenticated = computed(() => Boolean(this.user()));
  readonly isAdmin = computed(() => this.user()?.role === "ADMIN");

  private readToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  async restoreSession(): Promise<void> {
    if (!this.token()) return;
    try {
      const res = await firstValueFrom(
        this.apollo.query<{ me: User | null }>({
          query: GET_ME,
          fetchPolicy: "network-only",
        }),
      );
      if (res.data.me) {
        this.user.set(res.data.me);
      } else {
        this.logout();
      }
    } catch {
      this.logout();
    }
  }

  async login(email: string, password: string): Promise<User> {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.apollo.mutate<{ login: AuthPayload }>({
          mutation: LOGIN,
          variables: { input: { email, password } },
        }),
      );
      const payload = res.data?.login;
      if (!payload) throw new Error("Login failed.");
      this.setSession(payload);
      return payload.user;
    } finally {
      this.loading.set(false);
    }
  }

  async register(
    fullName: string,
    email: string,
    password: string,
  ): Promise<User> {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.apollo.mutate<{ register: AuthPayload }>({
          mutation: REGISTER,
          variables: { input: { fullName, email, password } },
        }),
      );
      const payload = res.data?.register;
      if (!payload) throw new Error("Registration failed.");
      this.setSession(payload);
      return payload.user;
    } finally {
      this.loading.set(false);
    }
  }

  private setSession(payload: AuthPayload): void {
    localStorage.setItem(TOKEN_KEY, payload.token);
    this.token.set(payload.token);
    this.user.set(payload.user);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.token.set(null);
    this.user.set(null);
  }
}
