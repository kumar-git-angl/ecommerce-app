import { Component, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { AuthService } from "../../core/services/auth.service";

@Component({
  selector: "app-auth",
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="max-w-md mx-auto px-5 sm:px-8 py-16 sm:py-24">
      <div class="text-center mb-10">
        <p class="eyebrow mb-2">Ecommerce Ang Member Access</p>
        <h1 class="font-serif text-5xl text-ink">
          {{ mode() === "login" ? "Sign In" : "Create Account" }}
        </h1>
      </div>

      <form (ngSubmit)="submit()" class="space-y-4">
        @if (mode() === "register") {
          <div>
            <label
              class="block text-[11px] uppercase tracking-editorial text-muted mb-1.5"
              >Full Name</label
            >
            <input
              type="text"
              name="fullName"
              [(ngModel)]="fullName"
              required
              class="input-editorial"
            />
          </div>
        }

        <div>
          <label
            class="block text-[11px] uppercase tracking-editorial text-muted mb-1.5"
            >Email Address</label
          >
          <input
            type="email"
            name="email"
            [(ngModel)]="email"
            required
            class="input-editorial"
          />
        </div>

        <div>
          <label
            class="block text-[11px] uppercase tracking-editorial text-muted mb-1.5"
            >Password</label
          >
          <input
            type="password"
            name="password"
            [(ngModel)]="password"
            required
            minlength="6"
            class="input-editorial"
          />
        </div>

        @if (error()) {
          <div
            class="border border-red-300 bg-red-50 text-red-800 px-4 py-3 text-xs"
          >
            {{ error() }}
          </div>
        }

        <button
          type="submit"
          [disabled]="authService.loading()"
          class="btn-primary w-full py-3.5 mt-2"
        >
          {{
            authService.loading()
              ? "Please wait..."
              : mode() === "login"
                ? "Sign In"
                : "Create Account"
          }}
        </button>
      </form>

      <div class="text-center mt-6 text-xs text-muted">
        @if (mode() === "login") {
          New to Ecommerce Ang?
          <a
            routerLink="/register"
            class="text-ink underline underline-offset-4 ml-1"
            >Create an account</a
          >
        } @else {
          Already have an account?
          <a
            routerLink="/login"
            class="text-ink underline underline-offset-4 ml-1"
            >Sign in</a
          >
        }
      </div>

      @if (mode() === "login") {
        <div class="mt-10 border border-border bg-surface/60 p-5 space-y-3">
          <p class="text-[11px] uppercase tracking-editorial text-muted">
            Demo Accounts (click to fill)
          </p>
          <div class="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              (click)="fillDemo('demo@solis.shop', 'Demo1234!')"
              class="flex-1 text-left border border-border bg-canvas px-3 py-2 text-xs hover:border-ink transition-colors"
            >
              <span class="block font-medium text-ink">Customer</span>
              <span class="text-muted">demo&#64;solis.shop</span>
            </button>
            <button
              type="button"
              (click)="fillDemo('admin@solis.shop', 'Admin1234!')"
              class="flex-1 text-left border border-border bg-canvas px-3 py-2 text-xs hover:border-ink transition-colors"
            >
              <span class="block font-medium text-ink">Admin</span>
              <span class="text-muted">admin&#64;solis.shop</span>
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class AuthComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);

  readonly mode = signal<"login" | "register">("login");
  fullName = "";
  email = "";
  password = "";
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      this.mode.set(data["mode"] === "register" ? "register" : "login");
      this.error.set(null);
    });
  }

  fillDemo(email: string, password: string): void {
    this.email = email;
    this.password = password;
    this.error.set(null);
  }

  async submit(): Promise<void> {
    this.error.set(null);
    try {
      const user =
        this.mode() === "login"
          ? await this.authService.login(this.email, this.password)
          : await this.authService.register(
              this.fullName,
              this.email,
              this.password,
            );
      if (user.role === "ADMIN") {
        void this.router.navigate(["/admin"]);
      } else {
        void this.router.navigate(["/account"]);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Authentication failed. Please check your credentials.";
      this.error.set(msg);
    }
  }
}
