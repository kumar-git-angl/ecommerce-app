import { Component, OnInit, inject, signal, computed } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { Apollo } from "apollo-angular";
import { firstValueFrom } from "rxjs";
import { GET_CATEGORIES, GET_PRODUCTS } from "../../core/graphql/operations";
import type {
  Category,
  Product,
  ProductConnection,
  ProductSort,
} from "../../core/models/store.models";
import { ProductCardComponent } from "../../shared/components/product-card/product-card.component";

@Component({
  selector: "app-shop",
  standalone: true,
  imports: [RouterLink, FormsModule, ProductCardComponent],
  templateUrl: "./shop.component.html",
})
export class ShopComponent implements OnInit {
  private readonly apollo = inject(Apollo);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly categories = signal<Category[]>([]);
  readonly products = signal<Product[]>([]);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly activeCategory = signal("all");

  searchQuery = "";
  sortBy: ProductSort = "FEATURED";
  private searchDebounce?: ReturnType<typeof setTimeout>;

  readonly activeCategoryLabel = computed(() => {
    const slug = this.activeCategory();
    if (slug === "all") return "All Objects";
    return this.categories().find((c) => c.slug === slug)?.name ?? slug;
  });

  readonly activeCategoryDescription = computed(() => {
    const slug = this.activeCategory();
    if (slug === "all")
      return "Complete collection of lighting, audio, workspace tools, and tactile ceramics.";
    return this.categories().find((c) => c.slug === slug)?.description ?? "";
  });

  async ngOnInit(): Promise<void> {
    try {
      const catRes = await firstValueFrom(
        this.apollo.query<{ categories: Category[] }>({
          query: GET_CATEGORIES,
        }),
      );
      this.categories.set(catRes.data.categories);
    } catch (err) {
      console.error(err);
    }

    this.route.paramMap.subscribe((params) => {
      this.activeCategory.set(params.get("slug") ?? "all");
      void this.fetchProducts();
    });

    this.route.queryParamMap.subscribe((qp) => {
      const q = qp.get("q") ?? "";
      if (q !== this.searchQuery) {
        this.searchQuery = q;
        void this.fetchProducts();
      }
    });
  }

  selectCategory(slug: string): void {
    this.activeCategory.set(slug);
    if (slug === "all") {
      void this.router.navigate(["/shop"], {
        queryParams: this.searchQuery ? { q: this.searchQuery } : {},
      });
    } else {
      void this.router.navigate(["/category", slug]);
    }
  }

  onSearchChange(): void {
    if (this.searchDebounce) clearTimeout(this.searchDebounce);
    this.searchDebounce = setTimeout(() => void this.fetchProducts(), 260);
  }

  clearSearch(): void {
    this.searchQuery = "";
    void this.fetchProducts();
  }

  resetFilters(): void {
    this.searchQuery = "";
    this.sortBy = "FEATURED";
    this.selectCategory("all");
    void this.fetchProducts();
  }

  async fetchProducts(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.apollo.query<{ products: ProductConnection }>({
          query: GET_PRODUCTS,
          variables: {
            category:
              this.activeCategory() === "all" ? null : this.activeCategory(),
            search: this.searchQuery.trim() || null,
            sort: this.sortBy,
            limit: 50,
          },
          fetchPolicy: "network-only",
        }),
      );
      this.products.set(res.data.products.items);
      this.total.set(res.data.products.total);
    } catch (err) {
      console.error("Failed to fetch products:", err);
    } finally {
      this.loading.set(false);
    }
  }
}
