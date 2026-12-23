import { Component, inject, signal, computed } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { CREATE_ORDER } from '../../core/graphql/operations';
import type { DeliveryMethod, Order } from '../../core/models/store.models';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, FormsModule],
  template: `
    <div class="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <div class="mb-10 border-b border-border pb-6">
        <p class="eyebrow mb-2">Secure Checkout</p>
        <h1 class="font-serif text-4xl sm:text-5xl text-ink leading-none">Complete Your Order</h1>
      </div>

      @if (cartService.cart().items.length === 0) {
        <div class="text-center py-20 border border-border bg-surface/40">
          <h2 class="font-serif text-3xl text-ink mb-2">Your bag is empty</h2>
          <p class="text-sm text-muted mb-6">Add an edition before proceeding to checkout.</p>
          <a routerLink="/shop" class="btn-primary">Return to Shop</a>
        </div>
      } @else {
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <!-- Form Column -->
          <form (ngSubmit)="placeOrder()" class="lg:col-span-7 space-y-10">
            <!-- Contact -->
            <section class="space-y-4">
              <h2 class="font-serif text-2xl text-ink">1. Contact Details</h2>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-[11px] uppercase tracking-editorial text-muted mb-1.5">Full Name</label>
                  <input type="text" name="customerName" [(ngModel)]="customerName" required class="input-editorial" />
                </div>
                <div>
                  <label class="block text-[11px] uppercase tracking-editorial text-muted mb-1.5">Email Address</label>
                  <input type="email" name="customerEmail" [(ngModel)]="customerEmail" required class="input-editorial" />
                </div>
              </div>
            </section>

            <!-- Shipping Address -->
            <section class="space-y-4">
              <h2 class="font-serif text-2xl text-ink">2. Shipping Address</h2>
              <div>
                <label class="block text-[11px] uppercase tracking-editorial text-muted mb-1.5">Street Address</label>
                <input type="text" name="street" [(ngModel)]="street" required class="input-editorial" />
              </div>
              <div>
                <label class="block text-[11px] uppercase tracking-editorial text-muted mb-1.5">Apartment / Suite (Optional)</label>
                <input type="text" name="apartment" [(ngModel)]="apartment" class="input-editorial" />
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="block text-[11px] uppercase tracking-editorial text-muted mb-1.5">City</label>
                  <input type="text" name="city" [(ngModel)]="city" required class="input-editorial" />
                </div>
                <div>
                  <label class="block text-[11px] uppercase tracking-editorial text-muted mb-1.5">State / Region</label>
                  <input type="text" name="state" [(ngModel)]="state" required class="input-editorial" />
                </div>
                <div>
                  <label class="block text-[11px] uppercase tracking-editorial text-muted mb-1.5">Postal Code</label>
                  <input type="text" name="postalCode" [(ngModel)]="postalCode" required class="input-editorial" />
                </div>
              </div>
              <div>
                <label class="block text-[11px] uppercase tracking-editorial text-muted mb-1.5">Country</label>
                <input type="text" name="country" [(ngModel)]="country" required class="input-editorial" />
              </div>
            </section>

            <!-- Delivery Method -->
            <section class="space-y-4">
              <h2 class="font-serif text-2xl text-ink">3. Delivery Method</h2>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label
                  class="border p-4 cursor-pointer transition-colors flex justify-between items-start gap-3"
                  [class]="deliveryMethod() === 'STANDARD' ? 'border-ink bg-surface/60' : 'border-border'"
                >
                  <div class="flex items-start gap-3">
                    <input
                      type="radio"
                      name="delivery"
                      value="STANDARD"
                      [checked]="deliveryMethod() === 'STANDARD'"
                      (change)="deliveryMethod.set('STANDARD')"
                      class="mt-1 accent-ink"
                    />
                    <div>
                      <p class="text-sm font-medium text-ink">Standard Shipping</p>
                      <p class="text-xs text-muted mt-0.5">4–6 business days</p>
                    </div>
                  </div>
                  <span class="text-sm tabular-nums text-ink">
                    {{ discountedSubtotal() >= 150 ? 'Free' : '$12.00' }}
                  </span>
                </label>

                <label
                  class="border p-4 cursor-pointer transition-colors flex justify-between items-start gap-3"
                  [class]="deliveryMethod() === 'EXPRESS' ? 'border-ink bg-surface/60' : 'border-border'"
                >
                  <div class="flex items-start gap-3">
                    <input
                      type="radio"
                      name="delivery"
                      value="EXPRESS"
                      [checked]="deliveryMethod() === 'EXPRESS'"
                      (change)="deliveryMethod.set('EXPRESS')"
                      class="mt-1 accent-ink"
                    />
                    <div>
                      <p class="text-sm font-medium text-ink">Express Courier</p>
                      <p class="text-xs text-muted mt-0.5">1–2 business days</p>
                    </div>
                  </div>
                  <span class="text-sm tabular-nums text-ink">$18.00</span>
                </label>
              </div>
            </section>

            <!-- Demo Payment Notice -->
            <section class="bg-surface/70 border border-border p-5 space-y-2">
              <p class="text-[11px] uppercase tracking-editorial text-accent font-medium">Demo Storefront Checkout</p>
              <p class="text-xs text-muted leading-relaxed">
                No real card is charged. Submitting places a live GraphQL mutation (<code class="text-ink">createOrder</code>)
                that records the order, decrements inventory, and clears your bag.
              </p>
            </section>

            @if (error()) {
              <div class="border border-red-300 bg-red-50 text-red-800 px-4 py-3 text-sm">
                {{ error() }}
              </div>
            }

            <button type="submit" [disabled]="submitting()" class="btn-primary w-full py-4">
              {{ submitting() ? 'Placing Order...' : 'Place Order · ' + formatMoney(estimatedTotal()) }}
            </button>
          </form>

          <!-- Summary Column -->
          <aside class="lg:col-span-5 bg-surface/60 border border-border p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
            <h2 class="font-serif text-2xl text-ink">Order Summary</h2>

            <div class="space-y-4 divide-y divide-border/70">
              @for (item of cartService.cart().items; track item.id) {
                <div class="flex gap-4 pt-4 first:pt-0">
                  <img [src]="item.product.imageUrl" [alt]="item.product.name" class="w-16 h-16 object-cover bg-surface shrink-0" />
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-medium text-ink truncate">{{ item.product.name }}</p>
                    <p class="text-xs text-muted">
                      {{ item.variantName || 'Standard' }} · Qty {{ item.quantity }}
                    </p>
                  </div>
                  <span class="text-sm tabular-nums text-ink shrink-0">{{ item.lineTotal | currency }}</span>
                </div>
              }
            </div>

            <!-- Promo Code -->
            <div class="border-t border-border pt-5">
              <div class="flex gap-2">
                <input
                  type="text"
                  name="promoInput"
                  [(ngModel)]="promoInput"
                  placeholder="Promo code (try WELCOME10)"
                  class="input-editorial bg-canvas py-2.5 text-xs uppercase"
                />
                <button type="button" (click)="applyPromo()" class="btn-secondary py-2.5 px-4 shrink-0">
                  Apply
                </button>
              </div>
              @if (promoMessage()) {
                <p class="text-xs mt-2" [class.text-sage]="appliedPromo() === 'WELCOME10'" [class.text-accent]="appliedPromo() !== 'WELCOME10'">
                  {{ promoMessage() }}
                </p>
              }
            </div>

            <!-- Totals -->
            <dl class="border-t border-border pt-5 space-y-2.5 text-sm">
              <div class="flex justify-between">
                <dt class="text-muted">Subtotal</dt>
                <dd class="tabular-nums text-ink">{{ cartService.subtotal() | currency }}</dd>
              </div>
              @if (discount() > 0) {
                <div class="flex justify-between text-sage">
                  <dt>Discount ({{ appliedPromo() }})</dt>
                  <dd class="tabular-nums">−{{ discount() | currency }}</dd>
                </div>
              }
              <div class="flex justify-between">
                <dt class="text-muted">Shipping</dt>
                <dd class="tabular-nums text-ink">
                  {{ shippingCost() === 0 ? 'Free' : (shippingCost() | currency) }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Estimated Tax (8%)</dt>
                <dd class="tabular-nums text-ink">{{ tax() | currency }}</dd>
              </div>
              <div class="flex justify-between border-t border-border pt-3 text-base font-medium text-ink">
                <dt>Total</dt>
                <dd class="tabular-nums">{{ estimatedTotal() | currency }}</dd>
              </div>
            </dl>
          </aside>
        </div>
      }
    </div>
  `,
})
export class CheckoutComponent {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);

  customerName = this.authService.user()?.fullName ?? '';
  customerEmail = this.authService.user()?.email ?? '';
  street = '';
  apartment = '';
  city = '';
  state = '';
  postalCode = '';
  country = 'United States';

  promoInput = '';
  readonly appliedPromo = signal<string | null>(null);
  readonly promoMessage = signal<string | null>(null);
  readonly deliveryMethod = signal<DeliveryMethod>('STANDARD');
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);

  readonly discount = computed(() =>
    this.appliedPromo() === 'WELCOME10' ? Number((this.cartService.subtotal() * 0.1).toFixed(2)) : 0
  );
  readonly discountedSubtotal = computed(() => Math.max(0, this.cartService.subtotal() - this.discount()));
  readonly shippingCost = computed(() =>
    this.deliveryMethod() === 'EXPRESS' ? 18 : this.discountedSubtotal() >= 150 ? 0 : 12
  );
  readonly tax = computed(() => Number((this.discountedSubtotal() * 0.08).toFixed(2)));
  readonly estimatedTotal = computed(() =>
    Number((this.discountedSubtotal() + this.shippingCost() + this.tax()).toFixed(2))
  );

  applyPromo(): void {
    const code = this.promoInput.trim().toUpperCase();
    if (code === 'WELCOME10') {
      this.appliedPromo.set('WELCOME10');
      this.promoMessage.set('10% welcome discount applied.');
    } else if (!code) {
      this.appliedPromo.set(null);
      this.promoMessage.set(null);
    } else {
      this.appliedPromo.set(null);
      this.promoMessage.set('Code not recognized. Try WELCOME10.');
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
        })
      );
      const order = res.data?.createOrder;
      if (!order) throw new Error('Order creation failed.');
      this.cartService.resetLocalCart();
      void this.router.navigate(['/order', order.orderNumber]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to place order. Please check your details.';
      this.error.set(msg);
    } finally {
      this.submitting.set(false);
    }
  }
}
