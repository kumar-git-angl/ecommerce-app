import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { GET_CATEGORIES, GET_PRODUCTS } from '../../core/graphql/operations';
import type { Category, Product, ProductConnection, ProductSort } from '../../core/models/store.models';
import { ProductCardComponent } from '../../shared/components/product-card.component';

@Component({
  selector: 'app-shop',
  standalone: true,
  imports: [RouterLink, FormsModule, ProductCardComponent],
  template: `
    <div class="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <!-- Page Heading -->
      <header class="border-b border-border pb-10 mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <nav class="text-[11px] uppercase tracking-editorial text-muted mb-3 flex items-center gap-2">
            <a routerLink="/" class="hover:text-ink">Home</a>
            <span>/</span>
            <span class="text-ink">{{ activeCategoryLabel() }}</span>
          </nav>
          <h1 class="font-serif text-5xl sm:text-6xl text-ink leading-none">
            {{ activeCategoryLabel() }}
          </h1>
          @if (activeCategoryDescription()) {
            <p class="text-sm text-muted mt-3 max-w-lg">{{ activeCategoryDescription() }}</p>
          }
        </div>
        <p class="text-xs uppercase tracking-editorial text-muted tabular-nums">
          {{ total() }} {{ total() === 1 ? 'object' : 'objects' }}
        </p>
      </header>

      <!-- Filter & Sort Bar -->
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10">
        <!-- Category Pills -->
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="selectCategory('all')"
            class="px-4 py-2 text-[11px] uppercase tracking-editorial border transition-colors"
            [class.bg-ink]="activeCategory() === 'all'"
            [class.text-canvas]="activeCategory() === 'all'"
            [class.border-ink]="activeCategory() === 'all'"
            [class.border-border]="activeCategory() !== 'all'"
            [class.text-muted]="activeCategory() !== 'all'"
            [class.hover:text-ink]="activeCategory() !== 'all'"
          >
            All Objects
          </button>
          @for (cat of categories(); track cat.id) {
            <button
              type="button"
              (click)="selectCategory(cat.slug)"
              class="px-4 py-2 text-[11px] uppercase tracking-editorial border transition-colors"
              [class.bg-ink]="activeCategory() === cat.slug"
              [class.text-canvas]="activeCategory() === cat.slug"
              [class.border-ink]="activeCategory() === cat.slug"
              [class.border-border]="activeCategory() !== cat.slug"
              [class.text-muted]="activeCategory() !== cat.slug"
              [class.hover:text-ink]="activeCategory() !== cat.slug"
            >
              {{ cat.name }}
            </button>
          }
        </div>

        <!-- Search + Sort -->
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <form (ngSubmit)="fetchProducts()" class="relative">
            <input
              type="text"
              name="q"
              [(ngModel)]="searchQuery"
              (ngModelChange)="onSearchChange()"
              placeholder="Filter by keyword..."
              class="input-editorial py-2 pr-8 w-full sm:w-56 text-xs"
            />
            @if (searchQuery) {
              <button
                type="button"
                (click)="clearSearch()"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink text-xs"
                aria-label="Clear search"
              >
                ✕
              </button>
            }
          </form>

          <select
            [(ngModel)]="sortBy"
            (ngModelChange)="fetchProducts()"
            class="input-editorial py-2 text-xs w-full sm:w-48 bg-canvas cursor-pointer"
          >
            <option value="FEATURED">Sort: Featured</option>
            <option value="PRICE_ASC">Price: Low to High</option>
            <option value="PRICE_DESC">Price: High to Low</option>
            <option value="RATING">Top Rated</option>
            <option value="NEWEST">Newest Arrivals</option>
          </select>
        </div>
      </div>

      <!-- Results Grid -->
      @if (loading()) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
          @for (n of [1, 2, 3, 4, 5, 6]; track n) {
            <div class="animate-pulse">
              <div class="aspect-square bg-surface mb-4"></div>
              <div class="h-4 bg-surface w-2/3 mb-2"></div>
              <div class="h-3 bg-surface w-1/2"></div>
            </div>
          }
        </div>
      } @else if (products().length === 0) {
        <div class="text-center py-24 border border-border bg-surface/40">
          <h2 class="font-serif text-3xl text-ink mb-2">No objects matched your search</h2>
          <p class="text-sm text-muted mb-6">Try removing a keyword or switching categories.</p>
          <button type="button" (click)="resetFilters()" class="btn-secondary">Reset Filters</button>
        </div>
      } @else {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
          @for (product of products(); track product.id) {
            <app-product-card [product]="product" />
          }
        </div>
      }
    </div>
  `,
})
export class ShopComponent implements OnInit {
  private readonly apollo = inject(Apollo);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly categories = signal<Category[]>([]);
  readonly products = signal<Product[]>([]);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly activeCategory = signal('all');

  searchQuery = '';
  sortBy: ProductSort = 'FEATURED';
  private searchDebounce?: ReturnType<typeof setTimeout>;

  readonly activeCategoryLabel = computed(() => {
    const slug = this.activeCategory();
    if (slug === 'all') return 'All Objects';
    return this.categories().find((c) => c.slug === slug)?.name ?? slug;
  });

  readonly activeCategoryDescription = computed(() => {
    const slug = this.activeCategory();
    if (slug === 'all') return 'Complete collection of lighting, audio, workspace tools, and tactile ceramics.';
    return this.categories().find((c) => c.slug === slug)?.description ?? '';
  });

  async ngOnInit(): Promise<void> {
    try {
      const catRes = await firstValueFrom(this.apollo.query<{ categories: Category[] }>({ query: GET_CATEGORIES }));
      this.categories.set(catRes.data.categories);
    } catch (err) {
      console.error(err);
    }

    this.route.paramMap.subscribe((params) => {
      this.activeCategory.set(params.get('slug') ?? 'all');
      void this.fetchProducts();
    });

    this.route.queryParamMap.subscribe((qp) => {
      const q = qp.get('q') ?? '';
      if (q !== this.searchQuery) {
        this.searchQuery = q;
        void this.fetchProducts();
      }
    });
  }

  selectCategory(slug: string): void {
    this.activeCategory.set(slug);
    if (slug === 'all') {
      void this.router.navigate(['/shop'], { queryParams: this.searchQuery ? { q: this.searchQuery } : {} });
    } else {
      void this.router.navigate(['/category', slug]);
    }
  }

  onSearchChange(): void {
    if (this.searchDebounce) clearTimeout(this.searchDebounce);
    this.searchDebounce = setTimeout(() => void this.fetchProducts(), 260);
  }

  clearSearch(): void {
    this.searchQuery = '';
    void this.fetchProducts();
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.sortBy = 'FEATURED';
    this.selectCategory('all');
    void this.fetchProducts();
  }

  async fetchProducts(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.apollo.query<{ products: ProductConnection }>({
          query: GET_PRODUCTS,
          variables: {
            category: this.activeCategory() === 'all' ? null : this.activeCategory(),
            search: this.searchQuery.trim() || null,
            sort: this.sortBy,
            limit: 50,
          },
          fetchPolicy: 'network-only',
        })
      );
      this.products.set(res.data.products.items);
      this.total.set(res.data.products.total);
    } catch (err) {
      console.error('Failed to fetch products:', err);
    } finally {
      this.loading.set(false);
    }
  }
}
