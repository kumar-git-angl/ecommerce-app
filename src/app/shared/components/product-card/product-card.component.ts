import { Component, Input, inject, signal } from "@angular/core";
import { CurrencyPipe } from "@angular/common";
import { RouterLink } from "@angular/router";
import { Product } from "../../../core/models/store.models";
import { CartService } from "../../../core/services/cart.service";

@Component({
  selector: "app-product-card",
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  templateUrl: "./product-card.component.html",
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
  private readonly cartService = inject(CartService);
  readonly adding = signal(false);

  async quickAdd(event: MouseEvent): Promise<void> {
    event.preventDefault();
    event.stopPropagation();
    this.adding.set(true);
    try {
      await this.cartService.addItem(
        this.product.id,
        1,
        this.product.variants[0]?.name ?? null,
        true,
      );
    } finally {
      this.adding.set(false);
    }
  }
}
