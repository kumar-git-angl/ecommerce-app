import { Injectable, inject, signal, computed } from "@angular/core";
import { Apollo } from "apollo-angular";
import { firstValueFrom } from "rxjs";
import {
  ADD_TO_CART,
  GET_CART,
  REMOVE_CART_ITEM,
  UPDATE_CART_ITEM,
} from "../graphql/operations";
import type { Cart } from "../models/store.models";

const SESSION_KEY = "Ecommerce Ang_cart_session";

@Injectable({ providedIn: "root" })
export class CartService {
  private readonly apollo = inject(Apollo);

  readonly sessionId = signal<string>(this.getOrCreateSessionId());
  readonly cart = signal<Cart>({
    sessionId: this.sessionId(),
    items: [],
    itemCount: 0,
    subtotal: 0,
    freeShippingThreshold: 150,
  });
  readonly isDrawerOpen = signal(false);
  readonly loading = signal(false);
  readonly toast = signal<string | null>(null);

  readonly itemCount = computed(() => this.cart().itemCount);
  readonly subtotal = computed(() => this.cart().subtotal);
  readonly freeShippingProgress = computed(() => {
    const threshold = this.cart().freeShippingThreshold || 150;
    return Math.min(100, Math.round((this.cart().subtotal / threshold) * 100));
  });
  readonly remainingForFreeShipping = computed(() => {
    const threshold = this.cart().freeShippingThreshold || 150;
    return Math.max(0, Number((threshold - this.cart().subtotal).toFixed(2)));
  });

  private toastTimer?: ReturnType<typeof setTimeout>;

  private getOrCreateSessionId(): string {
    try {
      let id = localStorage.getItem(SESSION_KEY);
      if (!id) {
        id =
          "sess_" +
          Math.random().toString(36).slice(2) +
          Date.now().toString(36);
        localStorage.setItem(SESSION_KEY, id);
      }
      return id;
    } catch {
      return "sess_fallback";
    }
  }

  openDrawer(): void {
    this.isDrawerOpen.set(true);
  }

  closeDrawer(): void {
    this.isDrawerOpen.set(false);
  }

  showToast(message: string): void {
    this.toast.set(message);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), 2800);
  }

  async loadCart(): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.apollo.query<{ cart: Cart }>({
          query: GET_CART,
          variables: { sessionId: this.sessionId() },
          fetchPolicy: "network-only",
        }),
      );
      if (res.data.cart) {
        this.cart.set(res.data.cart);
      }
    } catch (err) {
      console.error("Failed to load cart:", err);
    }
  }

  async addItem(
    productId: string,
    quantity = 1,
    variantName?: string | null,
    open = true,
  ): Promise<void> {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.apollo.mutate<{ addToCart: Cart }>({
          mutation: ADD_TO_CART,
          variables: {
            sessionId: this.sessionId(),
            productId,
            quantity,
            variantName: variantName ?? null,
          },
        }),
      );
      if (res.data?.addToCart) {
        this.cart.set(res.data.addToCart);
        if (open) {
          this.isDrawerOpen.set(true);
        } else {
          this.showToast("Added to bag");
        }
      }
    } finally {
      this.loading.set(false);
    }
  }

  async updateQuantity(itemId: string, quantity: number): Promise<void> {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.apollo.mutate<{ updateCartItem: Cart }>({
          mutation: UPDATE_CART_ITEM,
          variables: { sessionId: this.sessionId(), itemId, quantity },
        }),
      );
      if (res.data?.updateCartItem) {
        this.cart.set(res.data.updateCartItem);
      }
    } finally {
      this.loading.set(false);
    }
  }

  async removeItem(itemId: string): Promise<void> {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.apollo.mutate<{ removeCartItem: Cart }>({
          mutation: REMOVE_CART_ITEM,
          variables: { sessionId: this.sessionId(), itemId },
        }),
      );
      if (res.data?.removeCartItem) {
        this.cart.set(res.data.removeCartItem);
      }
    } finally {
      this.loading.set(false);
    }
  }

  resetLocalCart(): void {
    this.cart.set({
      sessionId: this.sessionId(),
      items: [],
      itemCount: 0,
      subtotal: 0,
      freeShippingThreshold: 150,
    });
  }
}
