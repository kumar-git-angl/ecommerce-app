import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { GET_ORDER } from '../../core/graphql/operations';
import type { Order } from '../../core/models/store.models';

@Component({
  selector: 'app-order-confirmation',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <div class="max-w-3xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
      @if (loading()) {
        <div class="text-center py-16 text-sm text-muted">Loading order details...</div>
      } @else if (!order()) {
        <div class="text-center py-20 border border-border bg-surface/50">
          <h1 class="font-serif text-4xl text-ink mb-2">Order not found</h1>
          <p class="text-sm text-muted mb-6">Check your confirmation number and try again.</p>
          <a routerLink="/shop" class="btn-primary">Continue Shopping</a>
        </div>
      } @else {
        @if (order(); as o) {
        <div class="text-center mb-12">
          <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-sage/15 text-sage mb-5">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="m5 13 4 4L19 7" />
            </svg>
          </div>
          <p class="eyebrow mb-2">Order Confirmed</p>
          <h1 class="font-serif text-5xl text-ink mb-3">Thank you, {{ o.customerName.split(' ')[0] }}.</h1>
          <p class="text-sm text-muted">
            Your order <span class="text-ink font-medium">{{ o.orderNumber }}</span> has been received and is
            currently being prepared.
          </p>
        </div>

        <div class="border border-border bg-canvas p-6 sm:p-10 space-y-8">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm border-b border-border pb-6">
            <div>
              <p class="text-[11px] uppercase tracking-editorial text-muted mb-1">Order Number</p>
              <p class="font-medium text-ink">{{ o.orderNumber }}</p>
            </div>
            <div>
              <p class="text-[11px] uppercase tracking-editorial text-muted mb-1">Date</p>
              <p class="text-ink">{{ o.createdAt | date: 'mediumDate' }}</p>
            </div>
            <div>
              <p class="text-[11px] uppercase tracking-editorial text-muted mb-1">Status</p>
              <span class="inline-block bg-surface text-ink text-[10px] uppercase tracking-editorial px-2.5 py-1">
                {{ o.status }}
              </span>
            </div>
          </div>

          <div class="space-y-4">
            <h2 class="text-[11px] uppercase tracking-editorial text-muted">Items</h2>
            @for (item of o.items; track item.id) {
              <div class="flex items-center gap-4">
                <img [src]="item.imageUrl" [alt]="item.productName" class="w-16 h-16 object-cover bg-surface shrink-0" />
                <div class="flex-1 min-w-0">
                  <a [routerLink]="['/product', item.productSlug]" class="text-sm font-medium text-ink hover:text-accent">
                    {{ item.productName }}
                  </a>
                  <p class="text-xs text-muted">
                    {{ item.variantName || 'Standard' }} · Qty {{ item.quantity }}
                  </p>
                </div>
                <span class="text-sm tabular-nums text-ink">{{ item.lineTotal | currency }}</span>
              </div>
            }
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-8 border-t border-border pt-6">
            <div class="text-sm">
              <h3 class="text-[11px] uppercase tracking-editorial text-muted mb-2">Shipping To</h3>
              <p class="text-ink font-medium">{{ o.customerName }}</p>
              <p class="text-muted">{{ o.shippingAddress.street }} {{ o.shippingAddress.apartment || '' }}</p>
              <p class="text-muted">
                {{ o.shippingAddress.city }}, {{ o.shippingAddress.state }} {{ o.shippingAddress.postalCode }}
              </p>
              <p class="text-muted">{{ o.shippingAddress.country }}</p>
              <p class="text-xs text-muted mt-2">{{ o.customerEmail }}</p>
            </div>

            <dl class="space-y-2 text-sm">
              <div class="flex justify-between">
                <dt class="text-muted">Subtotal</dt>
                <dd class="tabular-nums">{{ o.subtotal | currency }}</dd>
              </div>
              @if (o.discount > 0) {
                <div class="flex justify-between text-sage">
                  <dt>Discount ({{ o.promoCode }})</dt>
                  <dd class="tabular-nums">−{{ o.discount | currency }}</dd>
                </div>
              }
              <div class="flex justify-between">
                <dt class="text-muted">Shipping ({{ o.deliveryMethod }})</dt>
                <dd class="tabular-nums">{{ o.shippingCost === 0 ? 'Free' : (o.shippingCost | currency) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Tax</dt>
                <dd class="tabular-nums">{{ o.tax | currency }}</dd>
              </div>
              <div class="flex justify-between border-t border-border pt-2 font-medium text-base text-ink">
                <dt>Total</dt>
                <dd class="tabular-nums">{{ o.total | currency }}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div class="flex flex-wrap justify-center gap-4 mt-10">
          <a routerLink="/shop" class="btn-primary">Continue Shopping</a>
          <a routerLink="/account" class="btn-secondary">View Account</a>
        </div>
        }
      }
    </div>
  `,
})
export class OrderConfirmationComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly apollo = inject(Apollo);

  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);

  async ngOnInit(): Promise<void> {
    const orderNumber = this.route.snapshot.paramMap.get('orderNumber');
    if (!orderNumber) {
      this.loading.set(false);
      return;
    }
    try {
      const res = await firstValueFrom(
        this.apollo.query<{ order: Order | null }>({
          query: GET_ORDER,
          variables: { orderNumber },
          fetchPolicy: 'network-only',
        })
      );
      this.order.set(res.data.order);
    } catch (err) {
      console.error(err);
    } finally {
      this.loading.set(false);
    }
  }
}
