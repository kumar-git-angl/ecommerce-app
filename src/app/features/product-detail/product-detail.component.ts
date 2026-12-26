import { Component, OnInit, inject, signal } from "@angular/core";
import { CurrencyPipe, DatePipe } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { Apollo } from "apollo-angular";
import { firstValueFrom } from "rxjs";
import {
  CREATE_REVIEW,
  GET_PRODUCT_BY_SLUG,
} from "../../core/graphql/operations";
import type { Product, Review } from "../../core/models/store.models";
import { CartService } from "../../core/services/cart.service";
import { ProductCardComponent } from "../../shared/components/product-card/product-card.component";

@Component({
  selector: "app-product-detail",
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    FormsModule,
    ProductCardComponent,
  ],
  templateUrl: "./product-detail.component.html",
})
export class ProductDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly apollo = inject(Apollo);
  private readonly cartService = inject(CartService);

  readonly product = signal<Product | null>(null);
  readonly loading = signal(true);
  readonly activeImage = signal("");
  readonly selectedVariant = signal<string | null>(null);
  readonly quantity = signal(1);
  readonly adding = signal(false);

  reviewAuthor = "";
  reviewRating = 5;
  reviewComment = "";
  readonly submittingReview = signal(false);
  readonly reviewMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get("slug");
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
          fetchPolicy: "network-only",
        }),
      );
      const p = res.data.product;
      this.product.set(p);
      if (p) {
        this.activeImage.set(p.imageUrl);
        this.selectedVariant.set(p.variants[0]?.name ?? null);
      }
    } catch (err) {
      console.error("Failed to load product:", err);
    } finally {
      this.loading.set(false);
    }
  }

  async addToBag(product: Product): Promise<void> {
    this.adding.set(true);
    try {
      await this.cartService.addItem(
        product.id,
        this.quantity(),
        this.selectedVariant(),
        true,
      );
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
        }),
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
        this.reviewAuthor = "";
        this.reviewComment = "";
        this.reviewRating = 5;
        this.reviewMessage.set("Thank you — your review has been published.");
      }
    } catch {
      this.reviewMessage.set("Could not submit review right now.");
    } finally {
      this.submittingReview.set(false);
    }
  }
}
