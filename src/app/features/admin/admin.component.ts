import { Component, OnInit, inject, signal } from "@angular/core";
import { CurrencyPipe, DatePipe } from "@angular/common";
import { RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { Apollo } from "apollo-angular";
import { firstValueFrom } from "rxjs";
import {
  CREATE_PRODUCT,
  DELETE_PRODUCT,
  GET_ADMIN_DASHBOARD,
  UPDATE_ORDER_STATUS,
  UPDATE_PRODUCT,
} from "../../core/graphql/operations";
import type {
  AdminStats,
  Order,
  OrderStatus,
  Product,
  ProductConnection,
} from "../../core/models/store.models";
import { AuthService } from "../../core/services/auth.service";

@Component({
  selector: "app-admin",
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, FormsModule],
  template: `
    <div class="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      @if (!authService.isAdmin()) {
        <div
          class="text-center py-20 border border-border bg-surface/50 max-w-xl mx-auto"
        >
          <p class="eyebrow mb-2">Protected Area</p>
          <h1 class="font-serif text-4xl text-ink mb-3">
            Admin access required
          </h1>
          <p class="text-sm text-muted mb-6">
            Sign in with the studio admin account (<code
              >admin&#64;Ecommerce Ang.shop</code
            >
            / <code>Admin1234!</code>) to manage inventory and orders.
          </p>
          <a routerLink="/login" class="btn-primary">Go to Sign In</a>
        </div>
      } @else {
        <!-- Header -->
        <div
          class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-8 mb-10"
        >
          <div>
            <p class="eyebrow mb-2">Studio Operations</p>
            <h1 class="font-serif text-5xl text-ink leading-none">
              Admin Console
            </h1>
            @if (stats(); as s) {
              <p class="text-xs text-muted mt-2">
                Storage mode:
                <span class="uppercase tracking-editorial text-ink font-medium">
                  {{
                    s.databaseMode === "postgres"
                      ? "Neon PostgreSQL"
                      : "Local Seeded Demo Store"
                  }}
                </span>
              </p>
            }
          </div>
          <button type="button" (click)="openNewModal()" class="btn-primary">
            + Add Product
          </button>
        </div>

        <!-- KPIs -->
        @if (stats(); as s) {
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
            <div class="border border-border bg-canvas p-5">
              <p class="eyebrow">Revenue</p>
              <p class="font-serif text-4xl text-ink mt-2 tabular-nums">
                {{ s.totalRevenue | currency }}
              </p>
            </div>
            <div class="border border-border bg-canvas p-5">
              <p class="eyebrow">Orders</p>
              <p class="font-serif text-4xl text-ink mt-2 tabular-nums">
                {{ s.totalOrders }}
              </p>
            </div>
            <div class="border border-border bg-canvas p-5">
              <p class="eyebrow">Products</p>
              <p class="font-serif text-4xl text-ink mt-2 tabular-nums">
                {{ s.totalProducts }}
              </p>
            </div>
            <div class="border border-border bg-canvas p-5">
              <p class="eyebrow">Low Stock (&le;10)</p>
              <p
                class="font-serif text-4xl mt-2 tabular-nums"
                [class.text-accent]="s.lowStockProducts > 0"
                [class.text-ink]="s.lowStockProducts === 0"
              >
                {{ s.lowStockProducts }}
              </p>
            </div>
          </div>
        }

        <!-- Tabs -->
        <div
          class="flex items-center gap-6 border-b border-border mb-8 text-xs uppercase tracking-editorial"
        >
          <button
            type="button"
            (click)="tab.set('products')"
            class="pb-3 border-b-2 transition-colors"
            [class.border-ink]="tab() === 'products'"
            [class.text-ink]="tab() === 'products'"
            [class.border-transparent]="tab() !== 'products'"
            [class.text-muted]="tab() !== 'products'"
          >
            Inventory ({{ products().length }})
          </button>
          <button
            type="button"
            (click)="tab.set('orders')"
            class="pb-3 border-b-2 transition-colors"
            [class.border-ink]="tab() === 'orders'"
            [class.text-ink]="tab() === 'orders'"
            [class.border-transparent]="tab() !== 'orders'"
            [class.text-muted]="tab() !== 'orders'"
          >
            Orders ({{ orders().length }})
          </button>
        </div>

        @if (tab() === "products") {
          <div class="overflow-x-auto border border-border">
            <table class="w-full text-left text-sm">
              <thead
                class="bg-surface text-[11px] uppercase tracking-editorial text-muted border-b border-border"
              >
                <tr>
                  <th class="py-3.5 px-4">Product</th>
                  <th class="py-3.5 px-4">Category</th>
                  <th class="py-3.5 px-4">Price</th>
                  <th class="py-3.5 px-4">Stock</th>
                  <th class="py-3.5 px-4">Featured</th>
                  <th class="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border/70">
                @for (p of products(); track p.id) {
                  <tr class="hover:bg-surface/40 transition-colors">
                    <td class="py-3 px-4">
                      <div class="flex items-center gap-3">
                        <img
                          [src]="p.imageUrl"
                          [alt]="p.name"
                          class="w-10 h-10 object-cover bg-surface shrink-0"
                        />
                        <div>
                          <a
                            [routerLink]="['/product', p.slug]"
                            class="font-medium text-ink hover:text-accent"
                          >
                            {{ p.name }}
                          </a>
                          <p class="text-xs text-muted">{{ p.slug }}</p>
                        </div>
                      </div>
                    </td>
                    <td
                      class="py-3 px-4 text-xs uppercase tracking-editorial text-muted"
                    >
                      {{ p.categoryName }}
                    </td>
                    <td class="py-3 px-4 tabular-nums">
                      {{ p.price | currency }}
                    </td>
                    <td
                      class="py-3 px-4 tabular-nums"
                      [class.text-accent]="p.stock <= 10"
                      [class.font-medium]="p.stock <= 10"
                    >
                      {{ p.stock }}
                    </td>
                    <td class="py-3 px-4 text-xs">
                      {{ p.featured ? "Yes" : "—" }}
                    </td>
                    <td class="py-3 px-4 text-right space-x-3">
                      <button
                        type="button"
                        (click)="openEditModal(p)"
                        class="text-xs text-ink underline underline-offset-4 hover:text-accent"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        (click)="deleteProduct(p)"
                        class="text-xs text-muted hover:text-red-700"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <div class="overflow-x-auto border border-border">
            <table class="w-full text-left text-sm">
              <thead
                class="bg-surface text-[11px] uppercase tracking-editorial text-muted border-b border-border"
              >
                <tr>
                  <th class="py-3.5 px-4">Order</th>
                  <th class="py-3.5 px-4">Customer</th>
                  <th class="py-3.5 px-4">Date</th>
                  <th class="py-3.5 px-4">Total</th>
                  <th class="py-3.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border/70">
                @for (o of orders(); track o.id) {
                  <tr class="hover:bg-surface/40 transition-colors">
                    <td class="py-3 px-4">
                      <a
                        [routerLink]="['/order', o.orderNumber]"
                        class="font-medium text-ink hover:text-accent"
                      >
                        {{ o.orderNumber }}
                      </a>
                    </td>
                    <td class="py-3 px-4">
                      <p class="text-ink">{{ o.customerName }}</p>
                      <p class="text-xs text-muted">{{ o.customerEmail }}</p>
                    </td>
                    <td class="py-3 px-4 text-xs text-muted">
                      {{ o.createdAt | date: "mediumDate" }}
                    </td>
                    <td class="py-3 px-4 tabular-nums font-medium">
                      {{ o.total | currency }}
                    </td>
                    <td class="py-3 px-4">
                      <select
                        [ngModel]="o.status"
                        (ngModelChange)="updateOrderStatus(o.id, $event)"
                        class="border border-border bg-canvas text-xs px-2.5 py-1.5 uppercase tracking-editorial"
                      >
                        @for (st of statuses; track st) {
                          <option [value]="st">{{ st }}</option>
                        }
                      </select>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        <!-- Product Modal -->
        @if (modalOpen()) {
          <div
            class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/45 backdrop-blur-[2px]"
          >
            <div
              class="bg-canvas w-full max-w-lg border border-border p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-drawer"
            >
              <div class="flex items-center justify-between mb-6">
                <h2 class="font-serif text-3xl text-ink">
                  {{ editingId() ? "Edit Product" : "New Product" }}
                </h2>
                <button
                  type="button"
                  (click)="modalOpen.set(false)"
                  class="text-muted hover:text-ink"
                >
                  ✕
                </button>
              </div>
              <form (ngSubmit)="saveProduct()" class="space-y-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      class="block text-[11px] uppercase tracking-editorial text-muted mb-1"
                      >Name</label
                    >
                    <input
                      type="text"
                      name="name"
                      [(ngModel)]="form.name"
                      required
                      class="input-editorial py-2"
                    />
                  </div>
                  @if (!editingId()) {
                    <div>
                      <label
                        class="block text-[11px] uppercase tracking-editorial text-muted mb-1"
                        >Slug</label
                      >
                      <input
                        type="text"
                        name="slug"
                        [(ngModel)]="form.slug"
                        required
                        class="input-editorial py-2"
                      />
                    </div>
                  }
                </div>
                <div>
                  <label
                    class="block text-[11px] uppercase tracking-editorial text-muted mb-1"
                    >Subtitle</label
                  >
                  <input
                    type="text"
                    name="subtitle"
                    [(ngModel)]="form.subtitle"
                    required
                    class="input-editorial py-2"
                  />
                </div>
                <div>
                  <label
                    class="block text-[11px] uppercase tracking-editorial text-muted mb-1"
                    >Description</label
                  >
                  <textarea
                    name="description"
                    [(ngModel)]="form.description"
                    required
                    rows="3"
                    class="input-editorial py-2"
                  ></textarea>
                </div>
                <div class="grid grid-cols-3 gap-3">
                  <div>
                    <label
                      class="block text-[11px] uppercase tracking-editorial text-muted mb-1"
                      >Price ($)</label
                    >
                    <input
                      type="number"
                      name="price"
                      [(ngModel)]="form.price"
                      required
                      min="1"
                      step="0.01"
                      class="input-editorial py-2"
                    />
                  </div>
                  <div>
                    <label
                      class="block text-[11px] uppercase tracking-editorial text-muted mb-1"
                      >Stock</label
                    >
                    <input
                      type="number"
                      name="stock"
                      [(ngModel)]="form.stock"
                      required
                      min="0"
                      class="input-editorial py-2"
                    />
                  </div>
                  <div>
                    <label
                      class="block text-[11px] uppercase tracking-editorial text-muted mb-1"
                      >Category</label
                    >
                    <select
                      name="categorySlug"
                      [(ngModel)]="form.categorySlug"
                      class="input-editorial py-2 bg-canvas"
                    >
                      <option value="lighting">Lighting</option>
                      <option value="audio">Audio</option>
                      <option value="workspace">Workspace</option>
                      <option value="living">Living</option>
                    </select>
                  </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      class="block text-[11px] uppercase tracking-editorial text-muted mb-1"
                      >Image URL</label
                    >
                    <input
                      type="text"
                      name="imageUrl"
                      [(ngModel)]="form.imageUrl"
                      required
                      class="input-editorial py-2"
                    />
                  </div>
                  <div>
                    <label
                      class="block text-[11px] uppercase tracking-editorial text-muted mb-1"
                      >Badge (Optional)</label
                    >
                    <input
                      type="text"
                      name="badge"
                      [(ngModel)]="form.badge"
                      placeholder="New, Sale..."
                      class="input-editorial py-2"
                    />
                  </div>
                </div>
                <label class="flex items-center gap-2 text-xs text-ink">
                  <input
                    type="checkbox"
                    name="featured"
                    [(ngModel)]="form.featured"
                    class="accent-ink"
                  />
                  Feature on homepage
                </label>

                <div class="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    (click)="modalOpen.set(false)"
                    class="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    [disabled]="saving()"
                    class="btn-primary"
                  >
                    {{ saving() ? "Saving..." : "Save Product" }}
                  </button>
                </div>
              </form>
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class AdminComponent implements OnInit {
  private readonly apollo = inject(Apollo);
  readonly authService = inject(AuthService);

  readonly tab = signal<"products" | "orders">("products");
  readonly stats = signal<AdminStats | null>(null);
  readonly products = signal<Product[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly modalOpen = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly saving = signal(false);

  readonly statuses: OrderStatus[] = [
    "PROCESSING",
    "PACKED",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ];

  form = this.blankForm();

  private blankForm() {
    return {
      slug: "",
      name: "",
      subtitle: "",
      description: "",
      price: 150,
      stock: 10,
      categorySlug: "lighting",
      imageUrl: "/images/product-lamp-dome.jpg",
      badge: "",
      featured: false,
    };
  }

  async ngOnInit(): Promise<void> {
    if (!this.authService.isAuthenticated()) {
      await this.authService.restoreSession();
    }
    if (this.authService.isAdmin()) {
      await this.refresh();
    }
  }

  async refresh(): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.apollo.query<{
          adminStats: AdminStats;
          adminOrders: Order[];
          products: ProductConnection;
        }>({
          query: GET_ADMIN_DASHBOARD,
          fetchPolicy: "network-only",
        }),
      );
      this.stats.set(res.data.adminStats);
      this.orders.set(res.data.adminOrders);
      this.products.set(res.data.products.items);
    } catch (err) {
      console.error("Failed loading admin dashboard:", err);
    }
  }

  openNewModal(): void {
    this.editingId.set(null);
    this.form = this.blankForm();
    this.modalOpen.set(true);
  }

  openEditModal(p: Product): void {
    this.editingId.set(p.id);
    this.form = {
      slug: p.slug,
      name: p.name,
      subtitle: p.subtitle,
      description: p.description,
      price: p.price,
      stock: p.stock,
      categorySlug: p.categorySlug,
      imageUrl: p.imageUrl,
      badge: p.badge ?? "",
      featured: p.featured,
    };
    this.modalOpen.set(true);
  }

  async saveProduct(): Promise<void> {
    this.saving.set(true);
    try {
      const id = this.editingId();
      if (id) {
        await firstValueFrom(
          this.apollo.mutate({
            mutation: UPDATE_PRODUCT,
            variables: {
              id,
              input: {
                name: this.form.name,
                subtitle: this.form.subtitle,
                description: this.form.description,
                price: Number(this.form.price),
                stock: Number(this.form.stock),
                categorySlug: this.form.categorySlug,
                imageUrl: this.form.imageUrl,
                badge: this.form.badge || null,
                featured: this.form.featured,
              },
            },
          }),
        );
      } else {
        await firstValueFrom(
          this.apollo.mutate({
            mutation: CREATE_PRODUCT,
            variables: {
              input: {
                slug: this.form.slug.trim().toLowerCase().replace(/\s+/g, "-"),
                name: this.form.name,
                subtitle: this.form.subtitle,
                description: this.form.description,
                price: Number(this.form.price),
                stock: Number(this.form.stock),
                categorySlug: this.form.categorySlug,
                imageUrl: this.form.imageUrl,
                badge: this.form.badge || null,
                featured: this.form.featured,
              },
            },
          }),
        );
      }
      this.modalOpen.set(false);
      await this.refresh();
    } finally {
      this.saving.set(false);
    }
  }

  async deleteProduct(p: Product): Promise<void> {
    await firstValueFrom(
      this.apollo.mutate({ mutation: DELETE_PRODUCT, variables: { id: p.id } }),
    );
    await this.refresh();
  }

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
    await firstValueFrom(
      this.apollo.mutate({
        mutation: UPDATE_ORDER_STATUS,
        variables: { id: orderId, status },
      }),
    );
    await this.refresh();
  }
}
