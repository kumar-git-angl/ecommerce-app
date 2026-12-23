import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { CREATE_REVIEW, GET_PRODUCT_BY_SLUG } from '../../core/graphql/operations';
import type { Product, Review } from '../../core/models/store.models';
import { CartService } from '../../core/services/cart.service';
import { ProductCardComponent } from '../../shared/components/product-card.component';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, FormsModule, ProductCardComponent],
  template: `
    <div class="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
      @if (loading()) {
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 animate-pulse">
          <div class="lg:col-span-7 aspect-square bg-surface"></div>
          <div class="lg:col-span-5 space-y-4 pt-6">
            <div class="h-4 bg-surface w-24"></div>
            <div class="h-12 bg-surface w-3/4"></div>
            <div class="h-6 bg-surface w-1/4"></div>
            <div class="h-24 bg-surface w-full"></div>
          </div>
        </div>
      } @else if (!product()) {
        <div class="text-center py-24">
          <h1 class="font-serif text-4xl text-ink mb-3">Edition not found</h1>
          <a routerLink="/shop" class="btn-primary">Return to Catalog</a>
        </div>
      } @else {
        @if (product(); as p) {
        <!-- Breadcrumb -->
        <nav class="text-[11px] uppercase tracking-editorial text-muted mb-8 flex items-center gap-2">
          <a routerLink="/" class="hover:text-ink">Home</a>
          <span>/</span>
          <a [routerLink]="['/category', p.categorySlug]" class="hover:text-ink">{{ p.categoryName }}</a>
          <span>/</span>
          <span class="text-ink">{{ p.name }}</span>
        </nav>

        <!-- Product Main Layout -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <!-- Gallery -->
          <div class="lg:col-span-7 space-y-4">
            <div class="aspect-square bg-surface overflow-hidden">
              <img
                [src]="activeImage()"
                [alt]="p.name"
                class="w-full h-full object-cover"
              />
            </div>
            @if (p.gallery.length > 1) {
              <div class="grid grid-cols-4 gap-3">
                @for (img of p.gallery; track img) {
                  <button
                    type="button"
                    (click)="activeImage.set(img)"
                    class="aspect-square bg-surface overflow-hidden border-2 transition-colors"
                    [class.border-ink]="activeImage() === img"
                    [class.border-transparent]="activeImage() !== img"
                  >
                    <img [src]="img" [alt]="p.name" class="w-full h-full object-cover" />
                  </button>
                }
              </div>
            }
          </div>

          <!-- Purchase Column -->
          <div class="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            <div>
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="eyebrow">{{ p.categoryName }}</span>
                <span class="text-xs text-muted tabular-nums">
                  ★ {{ p.rating.toFixed(1) }} · {{ p.reviewCount }} reviews
                </span>
              </div>
              <h1 class="font-serif text-4xl sm:text-5xl text-ink leading-tight">{{ p.name }}</h1>
              <p class="text-sm text-muted mt-1.5">{{ p.subtitle }}</p>

              <div class="flex items-baseline gap-3 mt-5">
                <span class="text-2xl font-medium tabular-nums text-ink">{{ p.price | currency }}</span>
                @if (p.compareAtPrice) {
                  <span class="text-base tabular-nums text-muted line-through">
                    {{ p.compareAtPrice | currency }}
                  </span>
                }
              </div>
            </div>

            <p class="text-sm text-ink/80 leading-relaxed">{{ p.description }}</p>

            <!-- Variant Swatches -->
            @if (p.variants.length > 0) {
              <div class="space-y-2.5 pt-2">
                <p class="text-xs uppercase tracking-editorial text-muted">
                  Finish: <span class="text-ink">{{ selectedVariant() }}</span>
                </p>
                <div class="flex items-center gap-3">
                  @for (v of p.variants; track v.name) {
                    <button
                      type="button"
                      (click)="selectedVariant.set(v.name)"
                      class="w-8 h-8 rounded-full border-2 p-0.5 transition-all"
                      [class.border-ink]="selectedVariant() === v.name"
                      [class.border-transparent]="selectedVariant() !== v.name"
                      [title]="v.name"
                    >
                      <span
                        class="block w-full h-full rounded-full border border-ink/15"
                        [style.backgroundColor]="v.hex"
                      ></span>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- Stock Indicator -->
            <div class="flex items-center gap-2 text-xs">
              <span
                class="w-2 h-2 rounded-full"
                [class.bg-sage]="p.stock > 10"
                [class.bg-accent]="p.stock > 0 && p.stock <= 10"
                [class.bg-red-600]="p.stock === 0"
              ></span>
              @if (p.stock > 10) {
                <span class="text-muted">In stock · Ready to dispatch</span>
              } @else if (p.stock > 0) {
                <span class="text-accent font-medium">Low stock — only {{ p.stock }} left</span>
              } @else {
                <span class="text-red-700 font-medium">Currently out of stock</span>
              }
            </div>

            <!-- Quantity & CTA -->
            <div class="flex items-stretch gap-3 pt-2">
              <div class="inline-flex items-center border border-border">
                <button
                  type="button"
                  (click)="quantity.set(quantity() > 1 ? quantity() - 1 : 1)"
                  class="w-11 h-12 flex items-center justify-center text-muted hover:text-ink"
                >
                  −
                </button>
                <span class="w-10 text-center text-sm tabular-nums">{{ quantity() }}</span>
                <button
                  type="button"
                  (click)="quantity.set(quantity() < p.stock ? quantity() + 1 : p.stock)"
                  class="w-11 h-12 flex items-center justify-center text-muted hover:text-ink"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                (click)="addToBag(p)"
                [disabled]="adding() || p.stock === 0"
                class="btn-primary flex-1 h-12"
              >
                {{ p.stock === 0 ? 'Sold Out' : adding() ? 'Adding...' : 'Add to Bag' }}
              </button>
            </div>

            <!-- Specs Accordion -->
            <div class="border-t border-border pt-6 space-y-5">
              <div>
                <h3 class="text-[11px] uppercase tracking-editorial text-ink font-medium mb-3">
                  Specifications
                </h3>
                <dl class="divide-y divide-border/70">
                  @for (spec of p.specs; track spec.label) {
                    <div class="py-2.5 flex justify-between gap-4 text-xs">
                      <dt class="text-muted">{{ spec.label }}</dt>
                      <dd class="text-ink text-right">{{ spec.value }}</dd>
                    </div>
                  }
                </dl>
              </div>
              <div class="border-t border-border/70 pt-4 text-xs text-muted space-y-1.5">
                <p>Complimentary shipping on orders over $150.</p>
                <p>30-day studio returns &amp; 3-year hardware warranty included.</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Customer Reviews -->
        <section class="border-t border-border mt-20 pt-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div class="lg:col-span-5">
            <p class="eyebrow mb-2">Community Notes</p>
            <h2 class="font-serif text-4xl text-ink mb-3">Reviews</h2>
            <p class="text-sm text-muted mb-8">
              Average rating of <span class="text-ink font-medium">{{ p.rating.toFixed(1) }}</span> from
              {{ p.reviewCount }} verified customers.
            </p>

            <form (ngSubmit)="submitReview(p)" class="space-y-4 bg-surface/60 p-6 border border-border">
              <h3 class="text-xs uppercase tracking-editorial text-ink font-medium">Write a Review</h3>
              <input
                type="text"
                name="authorName"
                [(ngModel)]="reviewAuthor"
                required
                placeholder="Your name"
                class="input-editorial bg-canvas"
              />
              <div class="flex items-center gap-2">
                <span class="text-xs text-muted mr-2">Rating:</span>
                @for (star of [1, 2, 3, 4, 5]; track star) {
                  <button
                    type="button"
                    (click)="reviewRating = star"
                    class="text-lg transition-colors"
                    [class.text-accent]="star <= reviewRating"
                    [class.text-border]="star > reviewRating"
                  >
                    ★
                  </button>
                }
              </div>
              <textarea
                name="comment"
                [(ngModel)]="reviewComment"
                required
                rows="3"
                placeholder="Share how this object fits into your space..."
                class="input-editorial bg-canvas resize-none"
              ></textarea>
              <button type="submit" [disabled]="submittingReview()" class="btn-primary w-full">
                {{ submittingReview() ? 'Submitting...' : 'Submit Review' }}
              </button>
              @if (reviewMessage()) {
                <p class="text-xs text-sage">{{ reviewMessage() }}</p>
              }
            </form>
          </div>

          <div class="lg:col-span-7 space-y-6">
            @if ((p.reviews?.length ?? 0) === 0) {
              <p class="text-sm text-muted py-8">Be the first to share a note on the {{ p.name }}.</p>
            } @else {
              @for (review of p.reviews; track review.id) {
                <article class="border-b border-border pb-6">
                  <div class="flex items-center justify-between gap-2 mb-2">
                    <div class="flex items-center gap-3">
                      <span class="text-sm font-medium text-ink">{{ review.authorName }}</span>
                      @if (review.verifiedPurchase) {
                        <span class="text-[10px] uppercase tracking-editorial text-sage">Verified</span>
                      }
                    </div>
                    <span class="text-xs text-muted">{{ review.createdAt | date: 'mediumDate' }}</span>
                  </div>
                  <div class="text-accent text-xs mb-2">{{ '★'.repeat(review.rating) }}{{ '☆'.repeat(5 - review.rating) }}</div>
                  <p class="text-sm text-ink/80 leading-relaxed">{{ review.comment }}</p>
                </article>
              }
            }
          </div>
        </section>

        <!-- Related Products -->
        @if ((p.relatedProducts?.length ?? 0) > 0) {
          <section class="border-t border-border mt-20 pt-16">
            <div class="flex items-end justify-between mb-10">
              <div>
                <p class="eyebrow mb-2">Pair With</p>
                <h2 class="font-serif text-4xl text-ink">Related Editions</h2>
              </div>
              <a routerLink="/shop" class="btn-ghost">Shop All</a>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              @for (item of p.relatedProducts; track item.id) {
                <app-product-card [product]="item" />
              }
            </div>
          </section>
        }
        }
      }
    </div>
  `,
})
export class ProductDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly apollo = inject(Apollo);
  private readonly cartService = inject(CartService);

  readonly product = signal<Product | null>(null);
  readonly loading = signal(true);
  readonly activeImage = signal('');
  readonly selectedVariant = signal<string | null>(null);
  readonly quantity = signal(1);
  readonly adding = signal(false);

  reviewAuthor = '';
  reviewRating = 5;
  reviewComment = '';
  readonly submittingReview = signal(false);
  readonly reviewMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      if (slug) {
        void this.loadProduct(slug);
      }
    });
  }

  async loadProduct(slug: string): Promise<void> {
    this.loading.set(true);
    this.quantity.set(1);
    this.reviewMessage.set(null);
    try {
      const res = await firstValueFrom(
        this.apollo.query<{ product: Product | null }>({
          query: GET_PRODUCT_BY_SLUG,
          variables: { slug },
          fetchPolicy: 'network-only',
        })
      );
      const p = res.data.product;
      this.product.set(p);
      if (p) {
        this.activeImage.set(p.imageUrl);
        this.selectedVariant.set(p.variants[0]?.name ?? null);
      }
    } catch (err) {
      console.error('Failed to load product:', err);
    } finally {
      this.loading.set(false);
    }
  }

  async addToBag(product: Product): Promise<void> {
    this.adding.set(true);
    try {
      await this.cartService.addItem(product.id, this.quantity(), this.selectedVariant(), true);
    } finally {
      this.adding.set(false);
    }
  }

  async submitReview(product: Product): Promise<void> {
    if (!this.reviewAuthor.trim() || !this.reviewComment.trim()) return;
    this.submittingReview.set(true);
    this.reviewMessage.set(null);
    try {
      const res = await firstValueFrom(
        this.apollo.mutate<{ createReview: Review }>({
          mutation: CREATE_REVIEW,
          variables: {
            productId: product.id,
            authorName: this.reviewAuthor.trim(),
            rating: this.reviewRating,
            comment: this.reviewComment.trim(),
          },
        })
      );
      if (res.data?.createReview) {
        const current = this.product();
        if (current) {
          this.product.set({
            ...current,
            reviewCount: current.reviewCount + 1,
            reviews: [res.data.createReview, ...(current.reviews ?? [])],
          });
        }
        this.reviewAuthor = '';
        this.reviewComment = '';
        this.reviewRating = 5;
        this.reviewMessage.set('Thank you — your review has been published.');
      }
    } catch {
      this.reviewMessage.set('Could not submit review right now.');
    } finally {
      this.submittingReview.set(false);
    }
  }
}
