import { Component, Input, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import type { Product } from '../../core/models/store.models';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  template: `
    <article class="group flex flex-col">
      <div class="relative aspect-square bg-surface overflow-hidden mb-4">
        <a [routerLink]="['/product', product.slug]" class="block w-full h-full">
          <img
            [src]="product.imageUrl"
            [alt]="product.name"
            class="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            loading="lazy"
          />
        </a>

        @if (product.badge) {
          <span
            class="absolute top-3 left-3 bg-canvas/90 backdrop-blur-sm text-ink text-[10px] font-medium uppercase tracking-editorial px-2.5 py-1"
          >
            {{ product.badge }}
          </span>
        }

        <button
          type="button"
          (click)="quickAdd($event)"
          [disabled]="adding() || product.stock === 0"
          class="absolute inset-x-3 bottom-3 bg-canvas/95 backdrop-blur-sm text-ink text-[11px] font-medium uppercase tracking-editorial py-2.5 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 hover:bg-ink hover:text-canvas disabled:opacity-60"
        >
          {{ product.stock === 0 ? 'Sold Out' : adding() ? 'Adding...' : 'Quick Add' }}
        </button>
      </div>

      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <a
            [routerLink]="['/product', product.slug]"
            class="text-sm font-medium text-ink hover:text-accent transition-colors block truncate"
          >
            {{ product.name }}
          </a>
          <p class="text-xs text-muted mt-0.5 truncate">{{ product.subtitle }}</p>
        </div>

        <div class="text-right shrink-0">
          <span class="text-sm tabular-nums text-ink font-medium">{{ product.price | currency }}</span>
          @if (product.compareAtPrice) {
            <span class="block text-xs tabular-nums text-muted line-through">
              {{ product.compareAtPrice | currency }}
            </span>
          }
        </div>
      </div>

      <div class="flex items-center justify-between mt-2.5">
        <div class="flex items-center gap-1.5">
          @for (variant of product.variants.slice(0, 4); track variant.name) {
            <span
              class="w-3 h-3 rounded-full border border-ink/15"
              [style.backgroundColor]="variant.hex"
              [title]="variant.name"
            ></span>
          }
        </div>
        <span class="text-[11px] text-muted tabular-nums">
          ★ {{ product.rating.toFixed(1) }} ({{ product.reviewCount }})
        </span>
      </div>
    </article>
  `,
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
      await this.cartService.addItem(this.product.id, 1, this.product.variants[0]?.name ?? null, true);
    } finally {
      this.adding.set(false);
    }
  }
}
