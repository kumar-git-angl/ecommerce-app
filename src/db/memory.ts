import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { SEED_CATEGORIES, SEED_PRODUCTS, SEED_REVIEWS } from './seedData.js';
import type {
  AdminStats,
  CreateOrderInput,
  CreateProductInput,
  ProductFilter,
  Repository,
  UpdateProductInput,
} from './repository.types.js';
import type {
  CartItemRecord,
  CategoryRecord,
  OrderItemRecord,
  OrderRecord,
  OrderStatus,
  ProductRecord,
  ReviewRecord,
  UserRecord,
} from '../types.js';

function genOrderNumber(): string {
  const num = crypto.randomInt(100000, 999999);
  return `SOL-${num}`;
}

export class MemoryRepository implements Repository {
  readonly mode = 'memory' as const;

  private users: UserRecord[] = [];
  private categories: CategoryRecord[] = [];
  private products: ProductRecord[] = [];
  private reviews: ReviewRecord[] = [];
  private cartItems: CartItemRecord[] = [];
  private orders: OrderRecord[] = [];
  private subscribers: Set<string> = new Set();
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    const now = new Date().toISOString();

    const adminHash = await bcrypt.hash('Admin1234!', 10);
    const demoHash = await bcrypt.hash('Demo1234!', 10);
    this.users = [
      {
        id: crypto.randomUUID(),
        email: 'admin@solis.shop',
        passwordHash: adminHash,
        fullName: 'Solis Studio Admin',
        role: 'ADMIN',
        createdAt: now,
      },
      {
        id: crypto.randomUUID(),
        email: 'demo@solis.shop',
        passwordHash: demoHash,
        fullName: 'Alex Mercer',
        role: 'CUSTOMER',
        createdAt: now,
      },
    ];

    this.categories = SEED_CATEGORIES.map((c) => ({ ...c, id: crypto.randomUUID() }));

    this.products = SEED_PRODUCTS.map((p, idx) => ({
      ...p,
      id: crypto.randomUUID(),
      createdAt: new Date(Date.now() - idx * 86400000).toISOString(),
    }));

    for (const product of this.products) {
      const seedReviews = SEED_REVIEWS[product.slug];
      if (seedReviews) {
        for (const r of seedReviews) {
          this.reviews.push({
            ...r,
            id: crypto.randomUUID(),
            productId: product.id,
            createdAt: now,
          });
        }
      }
    }

    // Seed one sample order for demo account so order history looks alive
    const demoUser = this.users.find((u) => u.email === 'demo@solis.shop');
    const lamp = this.products.find((p) => p.slug === 'aura-dome-table-lamp');
    if (demoUser && lamp) {
      const orderId = crypto.randomUUID();
      this.orders.push({
        id: orderId,
        orderNumber: 'SOL-408219',
        userId: demoUser.id,
        sessionId: 'seed-session',
        customerName: demoUser.fullName,
        customerEmail: demoUser.email,
        shippingAddress: {
          street: '412 Hayes Street',
          apartment: 'Apt 3B',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94102',
          country: 'United States',
        },
        deliveryMethod: 'STANDARD',
        promoCode: null,
        subtotal: lamp.price,
        discount: 0,
        shippingCost: 0,
        tax: Number((lamp.price * 0.08).toFixed(2)),
        total: Number((lamp.price * 1.08).toFixed(2)),
        status: 'DELIVERED',
        createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        items: [
          {
            id: crypto.randomUUID(),
            orderId,
            productId: lamp.id,
            productName: lamp.name,
            productSlug: lamp.slug,
            imageUrl: lamp.imageUrl,
            variantName: lamp.variants[0]?.name ?? null,
            unitPrice: lamp.price,
            quantity: 1,
            lineTotal: lamp.price,
          },
        ],
      });
    }
  }

  async listCategories() {
    return this.categories
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => ({
        ...c,
        productCount: this.products.filter((p) => p.categorySlug === c.slug).length,
      }));
  }

  async listProducts(filter: ProductFilter) {
    let items = this.products.slice();

    if (filter.category && filter.category !== 'all') {
      items = items.filter((p) => p.categorySlug === filter.category);
    }
    if (filter.featured === true) {
      items = items.filter((p) => p.featured);
    }
    if (typeof filter.minPrice === 'number') {
      items = items.filter((p) => p.price >= filter.minPrice!);
    }
    if (typeof filter.maxPrice === 'number') {
      items = items.filter((p) => p.price <= filter.maxPrice!);
    }
    if (filter.search && filter.search.trim()) {
      const q = filter.search.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.categorySlug.toLowerCase().includes(q)
      );
    }

    switch (filter.sort) {
      case 'PRICE_ASC':
        items.sort((a, b) => a.price - b.price);
        break;
      case 'PRICE_DESC':
        items.sort((a, b) => b.price - a.price);
        break;
      case 'RATING':
        items.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case 'NEWEST':
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      default:
        items.sort((a, b) => Number(b.featured) - Number(a.featured) || b.reviewCount - a.reviewCount);
    }

    const total = items.length;
    const offset = Math.max(0, filter.offset ?? 0);
    const limit = filter.limit && filter.limit > 0 ? filter.limit : 50;
    return { items: items.slice(offset, offset + limit), total };
  }

  async getProductBySlug(slug: string) {
    return this.products.find((p) => p.slug === slug) ?? null;
  }

  async getProductById(id: string) {
    return this.products.find((p) => p.id === id) ?? null;
  }

  async getRelatedProducts(product: ProductRecord, limit = 4) {
    const sameCat = this.products.filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id);
    const others = this.products.filter((p) => p.categorySlug !== product.categorySlug && p.id !== product.id);
    return [...sameCat, ...others].slice(0, limit);
  }

  async createProduct(input: CreateProductInput) {
    const exists = this.products.some((p) => p.slug === input.slug);
    const finalSlug = exists ? `${input.slug}-${crypto.randomInt(100, 999)}` : input.slug;
    const product: ProductRecord = {
      id: crypto.randomUUID(),
      slug: finalSlug,
      name: input.name,
      subtitle: input.subtitle,
      description: input.description,
      price: Number(input.price),
      compareAtPrice: input.compareAtPrice != null ? Number(input.compareAtPrice) : null,
      categorySlug: input.categorySlug,
      imageUrl: input.imageUrl,
      gallery: input.gallery?.length ? input.gallery : [input.imageUrl],
      variants: input.variants ?? [],
      specs: input.specs ?? [],
      stock: input.stock,
      featured: Boolean(input.featured),
      rating: 5.0,
      reviewCount: 0,
      badge: input.badge ?? null,
      createdAt: new Date().toISOString(),
    };
    this.products.unshift(product);
    return product;
  }

  async updateProduct(id: string, input: UpdateProductInput) {
    const idx = this.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const current = this.products[idx];
    const updated: ProductRecord = {
      ...current,
      name: input.name ?? current.name,
      subtitle: input.subtitle ?? current.subtitle,
      description: input.description ?? current.description,
      price: input.price != null ? Number(input.price) : current.price,
      compareAtPrice: input.compareAtPrice !== undefined ? input.compareAtPrice : current.compareAtPrice,
      categorySlug: input.categorySlug ?? current.categorySlug,
      imageUrl: input.imageUrl ?? current.imageUrl,
      stock: input.stock != null ? input.stock : current.stock,
      featured: input.featured != null ? input.featured : current.featured,
      badge: input.badge !== undefined ? input.badge : current.badge,
    };
    this.products[idx] = updated;
    return updated;
  }

  async deleteProduct(id: string) {
    const before = this.products.length;
    this.products = this.products.filter((p) => p.id !== id);
    this.cartItems = this.cartItems.filter((c) => c.productId !== id);
    return this.products.length < before;
  }

  async listReviews(productId: string) {
    return this.reviews
      .filter((r) => r.productId === productId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createReview(productId: string, authorName: string, rating: number, comment: string) {
    const product = this.products.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found');
    const review: ReviewRecord = {
      id: crypto.randomUUID(),
      productId,
      authorName: authorName.trim(),
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      comment: comment.trim(),
      verifiedPurchase: true,
      createdAt: new Date().toISOString(),
    };
    this.reviews.unshift(review);

    const allReviews = this.reviews.filter((r) => r.productId === productId);
    const totalScore = product.rating * product.reviewCount + review.rating;
    product.reviewCount += 1;
    product.rating = Number((totalScore / product.reviewCount).toFixed(2));
    void allReviews;
    return review;
  }

  async findUserByEmail(email: string) {
    return this.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) ?? null;
  }

  async findUserById(id: string) {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async createUser(email: string, passwordHash: string, fullName: string, role: 'CUSTOMER' | 'ADMIN' = 'CUSTOMER') {
    const user: UserRecord = {
      id: crypto.randomUUID(),
      email: email.trim().toLowerCase(),
      passwordHash,
      fullName: fullName.trim(),
      role,
      createdAt: new Date().toISOString(),
    };
    this.users.push(user);
    return user;
  }

  async listCartItems(sessionId: string) {
    const result: (CartItemRecord & { product: ProductRecord })[] = [];
    for (const item of this.cartItems) {
      if (item.sessionId !== sessionId) continue;
      const product = this.products.find((p) => p.id === item.productId);
      if (product) result.push({ ...item, product });
    }
    return result.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async addToCart(sessionId: string, productId: string, quantity: number, variantName?: string | null) {
    const product = this.products.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found');
    const normalizedVariant = variantName ?? product.variants[0]?.name ?? null;
    const existing = this.cartItems.find(
      (c) => c.sessionId === sessionId && c.productId === productId && (c.variantName ?? null) === normalizedVariant
    );
    const now = new Date().toISOString();
    if (existing) {
      existing.quantity = Math.min(product.stock || 99, existing.quantity + Math.max(1, quantity));
      existing.updatedAt = now;
      return existing;
    }
    const item: CartItemRecord = {
      id: crypto.randomUUID(),
      sessionId,
      productId,
      variantName: normalizedVariant,
      quantity: Math.min(product.stock || 99, Math.max(1, quantity)),
      createdAt: now,
      updatedAt: now,
    };
    this.cartItems.push(item);
    return item;
  }

  async updateCartItem(itemId: string, quantity: number) {
    const idx = this.cartItems.findIndex((c) => c.id === itemId);
    if (idx === -1) return null;
    if (quantity <= 0) {
      this.cartItems.splice(idx, 1);
      return null;
    }
    const item = this.cartItems[idx];
    const product = this.products.find((p) => p.id === item.productId);
    item.quantity = Math.min(product?.stock || 99, quantity);
    item.updatedAt = new Date().toISOString();
    return item;
  }

  async removeCartItem(itemId: string) {
    const before = this.cartItems.length;
    this.cartItems = this.cartItems.filter((c) => c.id !== itemId);
    return this.cartItems.length < before;
  }

  async clearCart(sessionId: string) {
    this.cartItems = this.cartItems.filter((c) => c.sessionId !== sessionId);
    return true;
  }

  async createOrderFromCart(input: CreateOrderInput): Promise<OrderRecord> {
    const items = await this.listCartItems(input.sessionId);
    if (items.length === 0) {
      throw new Error('Your cart is empty.');
    }

    const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const promo = input.promoCode?.trim().toUpperCase() || null;
    const discount = promo === 'WELCOME10' ? Number((subtotal * 0.1).toFixed(2)) : 0;
    const discountedSubtotal = Math.max(0, subtotal - discount);
    const shippingCost =
      input.deliveryMethod === 'EXPRESS' ? 18 : discountedSubtotal >= 150 ? 0 : 12;
    const tax = Number((discountedSubtotal * 0.08).toFixed(2));
    const total = Number((discountedSubtotal + shippingCost + tax).toFixed(2));

    const orderId = crypto.randomUUID();
    const orderItems: OrderItemRecord[] = items.map((item) => {
      const product = this.products.find((p) => p.id === item.productId);
      if (product) {
        product.stock = Math.max(0, product.stock - item.quantity);
      }
      return {
        id: crypto.randomUUID(),
        orderId,
        productId: item.product.id,
        productName: item.product.name,
        productSlug: item.product.slug,
        imageUrl: item.product.imageUrl,
        variantName: item.variantName,
        unitPrice: item.product.price,
        quantity: item.quantity,
        lineTotal: Number((item.product.price * item.quantity).toFixed(2)),
      };
    });

    const order: OrderRecord = {
      id: orderId,
      orderNumber: genOrderNumber(),
      userId: input.userId ?? null,
      sessionId: input.sessionId,
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.trim().toLowerCase(),
      shippingAddress: input.shippingAddress,
      deliveryMethod: input.deliveryMethod,
      promoCode: discount > 0 ? promo : null,
      subtotal: Number(subtotal.toFixed(2)),
      discount,
      shippingCost,
      tax,
      total,
      status: 'PROCESSING',
      createdAt: new Date().toISOString(),
      items: orderItems,
    };

    this.orders.unshift(order);
    await this.clearCart(input.sessionId);
    return order;
  }

  async getOrderByNumber(orderNumber: string) {
    return this.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase()) ?? null;
  }

  async listOrdersByUser(userId: string) {
    return this.orders
      .filter((o) => o.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listAllOrders() {
    return this.orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateOrderStatus(id: string, status: OrderStatus) {
    const order = this.orders.find((o) => o.id === id);
    if (!order) return null;
    order.status = status;
    return order;
  }

  async subscribeNewsletter(email: string) {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !normalized.includes('@')) {
      return { success: false, message: 'Please enter a valid email address.' };
    }
    if (this.subscribers.has(normalized)) {
      return { success: true, message: 'You are already subscribed to Solis dispatches.' };
    }
    this.subscribers.add(normalized);
    return { success: true, message: 'Welcome to Solis. Use code WELCOME10 for 10% off.' };
  }

  async getAdminStats(): Promise<AdminStats> {
    const totalRevenue = this.orders
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + o.total, 0);
    return {
      totalProducts: this.products.length,
      lowStockProducts: this.products.filter((p) => p.stock <= 10).length,
      totalOrders: this.orders.length,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalSubscribers: this.subscribers.size,
    };
  }
}
