import { Component, inject, signal } from "@angular/core";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { AuthService } from "../../../core/services/auth.service";
import { CartService } from "../../../core/services/cart.service";

@Component({
  selector: "app-header",
  standalone: true,
  imports: [RouterLink, RouterLinkActive, FormsModule],
  templateUrl: "./header.component.html",
})
export class HeaderComponent {
  readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);
  private readonly router = inject(Router);

  readonly searchOpen = signal(false);
  readonly mobileOpen = signal(false);
  searchTerm = "";

  submitSearch(): void {
    const q = this.searchTerm.trim();
    this.searchOpen.set(false);
    void this.router.navigate(["/shop"], { queryParams: q ? { q } : {} });
  }
}
