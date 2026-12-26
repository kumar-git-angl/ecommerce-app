import { Component, OnInit, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { CartDrawerComponent } from "./shared/components/card-drawer/cart-drawer.component";
import { AuthService } from "./core/services/auth.service";
import { CartService } from "./core/services/cart.service";
import { FooterComponent } from "./shared/components/footer/footer.component";
import { HeaderComponent } from "./shared/components/header/header.component";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [
    RouterOutlet,
    HeaderComponent,
    FooterComponent,
    CartDrawerComponent,
  ],
  templateUrl: "./app.component.html",
})
export class AppComponent implements OnInit {
  private readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);

  ngOnInit(): void {
    void this.authService.restoreSession();
    void this.cartService.loadCart();
  }
}
