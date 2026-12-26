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
  templateUrl: "./admin.component.html",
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
