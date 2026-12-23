import { Component, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  template: `
    @if (cartService.isDrawerOpen()) {
      <div class="fixed inset-0 z-50 flex justify-end">
        <!-- Backdrop -->
        <div
          class="fixed inset-0 bg-ink/40 backdrop-blur-[2px] animate-fade-in"
          (click)="cartService.closeDrawer()"
        ></div>

        <!-- Panel -->
        <aside class="relative w-full max-w-md bg-canvas h-full flex flex-col shadow-drawer animate-slide-in">
          <!-- Header -->
          <div class="px-6 py-5 border-b border-border flex items-center justify-between">
            <div>
              <h2 class="font-serif text-2xl text-ink leading-none">Your Bag</h2>
              <p class="text-[11px] uppercase tracking-editorial text-muted mt-1">
                {{ cartService.itemCount() }} {{ cartService.itemCount() === 1 ? 'item' : 'items' }}
              </p>
            </div>
            <button
              type="button"
              (click)="cartService.closeDrawer()"
              class="p-2 text-muted hover:text-ink transition-colors"
              aria-label="Close bag"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
                <path stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <!-- Free Shipping Progress -->
          <div class="px-6 py-3.5 bg-surface/70 border-b border-border">
            @if (cartService.remainingForFreeShipping() > 0) {
              <p class="text-xs text-muted mb-2">
                Add <span class="text-ink font-medium">{{ cartService.remainingForFreeShipping() | currency }}</span>
                more for complimentary shipping.
              </p>
            } @else {
              <p class="text-xs text-sage font-medium mb-2">
                Complimentary standard shipping unlocked.
              </p>
            }
            <div class="h-1 w-full bg-border overflow-hidden">
              <div
                class="h-full bg-ink transition-all duration-300"
                [style.width.%]="cartService.freeShippingProgress()"
              ></div>
            </div>
          </div>

          <!-- Items -->
          <div class="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            @if (cartService.cart().items.length === 0) {
              <div class="h-full flex flex-col items-center justify-center text-center py-12">
                <p class="font-serif text-2xl text-ink mb-2">Your bag is empty</p>
                <p class="text-sm text-muted max-w-[240px] mb-6">
                  Explore our lighting, audio, workspace, and ceramic editions.
                </p>
                <a routerLink="/shop" (click)="cartService.closeDrawer()" class="btn-primary">
                  Browse Collection
                </a>
              </div>
            } @else {
              @for (item of cartService.cart().items; track item.id) {
                <div class="flex gap-4 pb-6 border-b border-border/70 last:border-b-0">
                  <a
                    [routerLink]="['/product', item.product.slug]"
                    (click)="cartService.closeDrawer()"
                    class="w-20 h-24 bg-surface shrink-0 overflow-hidden"
                  >
                    <img
                      [src]="item.product.imageUrl"
                      [alt]="item.product.name"
                      class="w-full h-full object-cover"
                    />
                  </a>

                  <div class="flex-1 min-w-0 flex flex-col justify-between">
                    <div class="flex items-start justify-between gap-2">
                      <div>
                        <a
                          [routerLink]="['/product', item.product.slug]"
                          (click)="cartService.closeDrawer()"
                          class="text-sm font-medium text-ink hover:text-accent transition-colors"
                        >
                          {{ item.product.name }}
                        </a>
                        @if (item.variantName) {
                          <p class="text-xs text-muted mt-0.5">{{ item.variantName }}</p>
                        }
                      </div>
                      <button
                        type="button"
                        (click)="cartService.removeItem(item.id)"
                        class="text-muted/70 hover:text-ink text-xs"
                        aria-label="Remove item"
                      >
                        ✕
                      </button>
                    </div>

                    <div class="flex items-center justify-between mt-3">
                      <div class="inline-flex items-center border border-border">
                        <button
                          type="button"
                          (click)="cartService.updateQuantity(item.id, item.quantity - 1)"
                          class="w-7 h-7 flex items-center justify-center text-muted hover:text-ink"
                        >
                          −
                        </button>
                        <span class="w-8 text-center text-xs tabular-nums">{{ item.quantity }}</span>
                        <button
                          type="button"
                          (click)="cartService.updateQuantity(item.id, item.quantity + 1)"
                          class="w-7 h-7 flex items-center justify-center text-muted hover:text-ink"
                        >
                          +
                        </button>
                      </div>
                      <span class="text-sm tabular-nums text-ink font-medium">
                        {{ item.lineTotal | currency }}
                      </span>
                    </div>
                  </div>
                </div>
              }
            }
          </div>

          <!-- Footer -->
          @if (cartService.cart().items.length > 0) {
            <div class="px-6 py-5 border-t border-border bg-canvas space-y-4">
              <div class="flex items-center justify-between text-sm">
                <span class="text-muted">Subtotal</span>
                <span class="text-base font-medium tabular-nums text-ink">
                  {{ cartService.subtotal() | currency }}
                </span>
              </div>
              <p class="text-[11px] text-muted">
                Taxes and promo codes (try <span class="text-ink font-medium">WELCOME10</span>) calculated at checkout.
              </p>
              <a
                routerLink="/checkout"
                (click)="cartService.closeDrawer()"
                class="btn-primary w-full"
              >
                Proceed to Checkout
              </a>
            </div>
          }
        </aside>
      </div>
    }
  `,
})
export class CartDrawerComponent {
  readonly cartService = inject(CartService);
}
