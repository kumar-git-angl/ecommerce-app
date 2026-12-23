import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { GET_MY_ORDERS } from '../../core/graphql/operations';
import type { Order } from '../../core/models/store.models';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <div class="max-w-5xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      @if (!authService.isAuthenticated()) {
        <div class="text-center py-20 border border-border bg-surface/50">
          <h1 class="font-serif text-4xl text-ink mb-2">Sign in to view your account</h1>
          <p class="text-sm text-muted mb-6">Track studio orders and manage your member profile.</p>
          <a routerLink="/login" class="btn-primary">Sign In</a>
        </div>
      } @else {
        @if (authService.user(); as user) {
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-8 mb-10">
          <div>
            <p class="eyebrow mb-2">Member Account</p>
            <h1 class="font-serif text-5xl text-ink leading-none">{{ user.fullName }}</h1>
            <p class="text-sm text-muted mt-2">
              {{ user.email }} · <span class="uppercase text-[11px] tracking-editorial">{{ user.role }}</span>
            </p>
          </div>
          <div class="flex items-center gap-3">
            @if (user.role === 'ADMIN') {
              <a routerLink="/admin" class="btn-secondary">Admin Console</a>
            }
            <button type="button" (click)="logout()" class="btn-ghost">Sign Out</button>
          </div>
        </div>

        <section>
          <h2 class="font-serif text-3xl text-ink mb-6">Order History</h2>

          @if (loading()) {
            <p class="text-sm text-muted">Loading orders...</p>
          } @else if (orders().length === 0) {
            <div class="border border-border bg-surface/40 p-10 text-center">
              <p class="text-sm text-muted mb-4">You haven't placed an order yet.</p>
              <a routerLink="/shop" class="btn-primary">Browse Collection</a>
            </div>
          } @else {
            <div class="space-y-6">
              @for (order of orders(); track order.id) {
                <article class="border border-border bg-canvas p-6">
                  <div class="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4 mb-4">
                    <div class="flex flex-wrap gap-6 text-xs">
                      <div>
                        <span class="block uppercase tracking-editorial text-muted">Order</span>
                        <span class="font-medium text-ink">{{ order.orderNumber }}</span>
                      </div>
                      <div>
                        <span class="block uppercase tracking-editorial text-muted">Date</span>
                        <span class="text-ink">{{ order.createdAt | date: 'mediumDate' }}</span>
                      </div>
                      <div>
                        <span class="block uppercase tracking-editorial text-muted">Total</span>
                        <span class="text-ink font-medium tabular-nums">{{ order.total | currency }}</span>
                      </div>
                    </div>
                    <div class="flex items-center gap-3">
                      <span class="bg-surface px-2.5 py-1 text-[10px] uppercase tracking-editorial text-ink">
                        {{ order.status }}
                      </span>
                      <a [routerLink]="['/order', order.orderNumber]" class="btn-ghost">Receipt</a>
                    </div>
                  </div>
                  <div class="flex flex-wrap gap-4">
                    @for (item of order.items; track item.id) {
                      <div class="flex items-center gap-3">
                        <img [src]="item.imageUrl" [alt]="item.productName" class="w-12 h-12 object-cover bg-surface" />
                        <div class="text-xs">
                          <p class="text-ink font-medium">{{ item.productName }}</p>
                          <p class="text-muted">Qty {{ item.quantity }} · {{ item.unitPrice | currency }}</p>
                        </div>
                      </div>
                    }
                  </div>
                </article>
              }
            </div>
          }
        </section>
        }
      }
    </div>
  `,
})
export class AccountComponent implements OnInit {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);

  readonly orders = signal<Order[]>([]);
  readonly loading = signal(false);

  async ngOnInit(): Promise<void> {
    if (!this.authService.isAuthenticated()) {
      await this.authService.restoreSession();
    }
    if (this.authService.isAuthenticated()) {
      await this.loadOrders();
    }
  }

  async loadOrders(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.apollo.query<{ myOrders: Order[] }>({
          query: GET_MY_ORDERS,
          fetchPolicy: 'network-only',
        })
      );
      this.orders.set(res.data.myOrders);
    } catch (err) {
      console.error(err);
    } finally {
      this.loading.set(false);
    }
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/']);
  }
}
