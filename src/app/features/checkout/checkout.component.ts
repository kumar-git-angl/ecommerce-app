import { Component, inject, signal, computed } from "@angular/core";
import { CurrencyPipe } from "@angular/common";
import { Router, RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { Apollo } from "apollo-angular";
import { firstValueFrom } from "rxjs";
import { CREATE_ORDER } from "../../core/graphql/operations";
import type { DeliveryMethod, Order } from "../../core/models/store.models";
import { AuthService } from "../../core/services/auth.service";
import { CartService } from "../../core/services/cart.service";

@Component({
  selector: "app-checkout",
  standalone: true,
  imports: [CurrencyPipe, RouterLink, FormsModule],
  templateUrl: "./checkout.component.html",
})
export class CheckoutComponent {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);

  customerName = this.authService.user()?.fullName ?? "";
  customerEmail = this.authService.user()?.email ?? "";
  street = "";
  apartment = "";
  city = "";
  state = "";
  postalCode = "";
  country = "United States";

  promoInput = "";
  readonly appliedPromo = signal<string | null>(null);
  readonly promoMessage = signal<string | null>(null);
  readonly deliveryMethod = signal<DeliveryMethod>("STANDARD");
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);

  readonly discount = computed(() =>
    this.appliedPromo() === "WELCOME10"
      ? Number((this.cartService.subtotal() * 0.1).toFixed(2))
      : 0,
  );
  readonly discountedSubtotal = computed(() =>
    Math.max(0, this.cartService.subtotal() - this.discount()),
  );
  readonly shippingCost = computed(() =>
    this.deliveryMethod() === "EXPRESS"
      ? 18
      : this.discountedSubtotal() >= 150
        ? 0
        : 12,
  );
  readonly tax = computed(() =>
    Number((this.discountedSubtotal() * 0.08).toFixed(2)),
  );
  readonly estimatedTotal = computed(() =>
    Number(
      (this.discountedSubtotal() + this.shippingCost() + this.tax()).toFixed(2),
    ),
  );

  applyPromo(): void {
    const code = this.promoInput.trim().toUpperCase();
    if (code === "WELCOME10") {
      this.appliedPromo.set("WELCOME10");
      this.promoMessage.set("10% welcome discount applied.");
    } else if (!code) {
      this.appliedPromo.set(null);
      this.promoMessage.set(null);
    } else {
      this.appliedPromo.set(null);
      this.promoMessage.set("Code not recognized. Try WELCOME10.");
    }
  }

  formatMoney(val: number): string {
    return `$${val.toFixed(2)}`;
  }

  async placeOrder(): Promise<void> {
    this.submitting.set(true);
    this.error.set(null);
    try {
      const res = await firstValueFrom(
        this.apollo.mutate<{ createOrder: Order }>({
          mutation: CREATE_ORDER,
          variables: {
            input: {
              sessionId: this.cartService.sessionId(),
              customerName: this.customerName.trim(),
              customerEmail: this.customerEmail.trim(),
              shippingAddress: {
                street: this.street.trim(),
                apartment: this.apartment.trim() || null,
                city: this.city.trim(),
                state: this.state.trim(),
                postalCode: this.postalCode.trim(),
                country: this.country.trim(),
              },
              deliveryMethod: this.deliveryMethod(),
              promoCode: this.appliedPromo(),
            },
          },
        }),
      );
      const order = res.data?.createOrder;
      if (!order) throw new Error("Order creation failed.");
      this.cartService.resetLocalCart();
      void this.router.navigate(["/order", order.orderNumber]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to place order. Please check your details.";
      this.error.set(msg);
    } finally {
      this.submitting.set(false);
    }
  }
}
