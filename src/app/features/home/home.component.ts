import { Component, OnInit, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { Apollo } from "apollo-angular";
import { firstValueFrom } from "rxjs";
import {
  GET_CATEGORIES,
  GET_PRODUCTS,
  SUBSCRIBE_NEWSLETTER,
} from "../../core/graphql/operations";
import type {
  Category,
  Product,
  ProductConnection,
} from "../../core/models/store.models";
import { ProductCardComponent } from "../../shared/components/product-card.component";

@Component({
  selector: "app-home",
  standalone: true,
  imports: [RouterLink, FormsModule, ProductCardComponent],
  template: `
    <!-- Hero Banner -->
    <section
      class="relative w-full h-[78vh] min-h-[540px] max-h-[820px] overflow-hidden bg-surface"
    >
      <img
        src="/images/hero-living.jpg"
        alt="Minimalist sunlit living room with brass table lamp"
        class="w-full h-full object-cover object-center"
      />
      <div
        class="absolute inset-0 bg-gradient-to-t from-ink/60 via-ink/20 to-transparent"
      ></div>

      <div
        class="absolute inset-0 max-w-7xl mx-auto px-5 sm:px-8 flex flex-col justify-end pb-14 sm:pb-20"
      >
        <div class="max-w-xl animate-fade-up">
          <p
            class="text-[11px] uppercase tracking-editorial text-canvas/85 mb-3"
          >
            Autumn / Winter Edition
          </p>
          <h1
            class="font-serif text-5xl sm:text-7xl text-canvas leading-[1.02] tracking-tight mb-5"
          >
            Objects shaped for<br />quiet, enduring light.
          </h1>
          <p
            class="text-sm sm:text-base text-canvas/85 leading-relaxed mb-8 max-w-md"
          >
            Thoughtfully engineered lighting, acoustic pieces, and wheel-thrown
            ceramics designed to age with grace.
          </p>
          <div class="flex flex-wrap items-center gap-4">
            <a
              routerLink="/shop"
              class="bg-canvas text-ink px-7 py-3.5 text-xs font-medium uppercase tracking-editorial hover:bg-[#E6C5AE] transition-colors"
            >
              Explore Collection
            </a>
            <a
              routerLink="/category/lighting"
              class="border border-canvas/70 text-canvas px-7 py-3.5 text-xs font-medium uppercase tracking-editorial hover:bg-canvas hover:text-ink transition-colors"
            >
              Shop Lighting
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- Studio Pillars -->
    <section class="border-b border-border bg-canvas">
      <div
        class="max-w-7xl mx-auto px-5 sm:px-8 py-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center sm:text-left"
      >
        <div class="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <span class="font-serif text-2xl text-accent">01</span>
          <div>
            <p
              class="text-xs uppercase tracking-editorial text-ink font-medium"
            >
              Small-Batch Craft
            </p>
            <p class="text-xs text-muted mt-0.5">
              Solid brass, white oak & speckled stoneware
            </p>
          </div>
        </div>
        <div class="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <span class="font-serif text-2xl text-accent">02</span>
          <div>
            <p
              class="text-xs uppercase tracking-editorial text-ink font-medium"
            >
              Complimentary Shipping
            </p>
            <p class="text-xs text-muted mt-0.5">
              Carbon-neutral delivery on orders over $150
            </p>
          </div>
        </div>
        <div class="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <span class="font-serif text-2xl text-accent">03</span>
          <div>
            <p
              class="text-xs uppercase tracking-editorial text-ink font-medium"
            >
              3-Year Guarantee
            </p>
            <p class="text-xs text-muted mt-0.5">
              Repairable components and lasting warranty
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Categories Showcase -->
    <section class="max-w-7xl mx-auto px-5 sm:px-8 pt-20 pb-12">
      <div class="flex items-end justify-between gap-4 mb-10">
        <div>
          <p class="eyebrow mb-2">Shop by Discipline</p>
          <h2 class="font-serif text-4xl sm:text-5xl text-ink leading-none">
            Curated Categories
          </h2>
        </div>
        <a routerLink="/shop" class="btn-ghost hidden sm:inline-flex"
          >View All</a
        >
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        @for (cat of categories(); track cat.id) {
          <a [routerLink]="['/category', cat.slug]" class="group block">
            <div class="aspect-[4/5] bg-surface overflow-hidden mb-3 relative">
              <img
                [src]="cat.imageUrl"
                [alt]="cat.name"
                class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div
                class="absolute inset-0 bg-ink/0 group-hover:bg-ink/10 transition-colors"
              ></div>
            </div>
            <div class="flex items-baseline justify-between gap-2">
              <h3
                class="font-serif text-2xl text-ink group-hover:text-accent transition-colors"
              >
                {{ cat.name }}
              </h3>
              <span class="text-[11px] uppercase tracking-editorial text-muted"
                >{{ cat.productCount }} items</span
              >
            </div>
            <p class="text-xs text-muted mt-1 line-clamp-2">
              {{ cat.description }}
            </p>
          </a>
        }
      </div>
    </section>

    <!-- Featured Products -->
    <section class="max-w-7xl mx-auto px-5 sm:px-8 py-16">
      <div class="flex items-end justify-between gap-4 mb-10">
        <div>
          <p class="eyebrow mb-2">Seasonal Favorites</p>
          <h2 class="font-serif text-4xl sm:text-5xl text-ink leading-none">
            Featured Editions
          </h2>
        </div>
        <a routerLink="/shop" class="btn-ghost">Shop Full Catalog</a>
      </div>

      @if (loading()) {
        <div
          class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10"
        >
          @for (n of [1, 2, 3, 4, 5, 6]; track n) {
            <div class="animate-pulse">
              <div class="aspect-square bg-surface mb-4"></div>
              <div class="h-4 bg-surface w-2/3 mb-2"></div>
              <div class="h-3 bg-surface w-1/2"></div>
            </div>
          }
        </div>
      } @else {
        <div
          class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12"
        >
          @for (product of featuredProducts(); track product.id) {
            <app-product-card [product]="product" />
          }
        </div>
      }
    </section>

    <!-- Editorial Story Split -->
    <section class="bg-surface/80 my-10">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2">
        <div class="aspect-[4/3] lg:aspect-auto overflow-hidden">
          <img
            src="/images/story-studio.jpg"
            alt="Sunlit Ecommerce Ang studio desk with oak organizer and brass lamp"
            class="w-full h-full object-cover"
          />
        </div>
        <div
          class="px-6 sm:px-14 lg:px-20 py-16 lg:py-24 flex flex-col justify-center"
        >
          <p class="eyebrow mb-3">Our Philosophy</p>
          <h2
            class="font-serif text-4xl sm:text-5xl text-ink leading-[1.08] mb-6"
          >
            Fewer things, crafted to stay within reach.
          </h2>
          <p
            class="text-sm sm:text-base text-muted leading-relaxed mb-8 max-w-md"
          >
            Every Ecommerce Ang piece begins with raw, honest materials—uncoated
            brushed brass, high-fired stoneware, recycled aluminum, and European
            white oak—paired with modern acoustics and warm dimmable optics.
          </p>
          <div>
            <a routerLink="/shop" class="btn-secondary"
              >Read & Shop the Collection</a
            >
          </div>
        </div>
      </div>
    </section>

    <!-- Newsletter Band -->
    <section class="max-w-3xl mx-auto px-5 sm:px-8 pt-20 pb-8 text-center">
      <p class="eyebrow mb-3">Private Dispatch</p>
      <h2 class="font-serif text-4xl sm:text-5xl text-ink mb-4">
        Take 10% off your first edition.
      </h2>
      <p class="text-sm text-muted max-w-md mx-auto mb-8">
        Occasional notes from our studio on new lighting releases, restocks, and
        quiet living.
      </p>
      <form
        (ngSubmit)="joinNewsletter()"
        class="max-w-md mx-auto flex flex-col sm:flex-row gap-3"
      >
        <input
          type="email"
          name="email"
          [(ngModel)]="newsletterEmail"
          required
          placeholder="you@example.com"
          class="input-editorial flex-1"
        />
        <button
          type="submit"
          [disabled]="subscribing()"
          class="btn-primary shrink-0"
        >
          {{ subscribing() ? "Joining..." : "Subscribe" }}
        </button>
      </form>
      @if (newsletterMessage()) {
        <p class="text-xs text-accent mt-4">{{ newsletterMessage() }}</p>
      }
    </section>
  `,
})
export class HomeComponent implements OnInit {
  private readonly apollo = inject(Apollo);

  readonly categories = signal<Category[]>([]);
  readonly featuredProducts = signal<Product[]>([]);
  readonly loading = signal(true);

  newsletterEmail = "";
  readonly subscribing = signal(false);
  readonly newsletterMessage = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    try {
      const [catRes, prodRes] = await Promise.all([
        firstValueFrom(
          this.apollo.query<{ categories: Category[] }>({
            query: GET_CATEGORIES,
          }),
        ),
        firstValueFrom(
          this.apollo.query<{ products: ProductConnection }>({
            query: GET_PRODUCTS,
            variables: { featured: true, limit: 6 },
          }),
        ),
      ]);
      this.categories.set(catRes.data.categories);
      this.featuredProducts.set(prodRes.data.products.items);
    } catch (err) {
      console.error("Failed loading home catalog:", err);
    } finally {
      this.loading.set(false);
    }
  }

  async joinNewsletter(): Promise<void> {
    if (!this.newsletterEmail.trim()) return;
    this.subscribing.set(true);
    this.newsletterMessage.set(null);
    try {
      const res = await firstValueFrom(
        this.apollo.mutate<{
          subscribeNewsletter: { success: boolean; message: string };
        }>({
          mutation: SUBSCRIBE_NEWSLETTER,
          variables: { email: this.newsletterEmail.trim() },
        }),
      );
      this.newsletterMessage.set(
        res.data?.subscribeNewsletter.message ?? "Thank you for subscribing.",
      );
      if (res.data?.subscribeNewsletter.success) this.newsletterEmail = "";
    } catch {
      this.newsletterMessage.set(
        "Could not subscribe right now. Please try again.",
      );
    } finally {
      this.subscribing.set(false);
    }
  }
}
