import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './shared/components/header.component';
import { FooterComponent } from './shared/components/footer.component';
import { CartDrawerComponent } from './shared/components/cart-drawer.component';
import { AuthService } from './core/services/auth.service';
import { CartService } from './core/services/cart.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent, CartDrawerComponent],
  template: `
    <div class="min-h-screen flex flex-col bg-canvas text-ink">
      <app-header />
      <main class="flex-1">
        <router-outlet />
      </main>
      <app-footer />
      <app-cart-drawer />

      @if (cartService.toast(); as message) {
        <div
          class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-ink text-canvas px-6 py-3 text-xs uppercase tracking-editorial shadow-soft animate-fade-up"
        >
          {{ message }}
        </div>
      }
    </div>
  `,
})
export class AppComponent implements OnInit {
  private readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);

  ngOnInit(): void {
    void this.authService.restoreSession();
    void this.cartService.loadCart();
  }
}
