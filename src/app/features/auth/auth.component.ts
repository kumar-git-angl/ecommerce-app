import { Component, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { AuthService } from "../../core/services/auth.service";

@Component({
  selector: "app-auth",
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: "./auth.component.html",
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
