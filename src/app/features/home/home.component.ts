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
import { ProductCardComponent } from "../../shared/components/product-card/product-card.component";

@Component({
  selector: "app-home",
  standalone: true,
  imports: [RouterLink, FormsModule, ProductCardComponent],
  templateUrl: "./home.component.html",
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
