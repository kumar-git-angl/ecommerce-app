import type {
  CartItemRecord,
  CategoryRecord,
  OrderRecord,
  OrderStatus,
  ProductRecord,
  ProductSpec,
  ReviewRecord,
  ShippingAddress,
  UserRecord,
  VariantOption,
} from '../types.js';

export interface ProductFilter {
  category?: string | null;
  search?: string | null;
  sort?: 'FEATURED' | 'PRICE_ASC' | 'PRICE_DESC' | 'RATING' | 'NEWEST' | null;
  featured?: boolean | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  limit?: number | null;
  offset?: number | null;
}

export interface CreateProductInput {
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  categorySlug: string;
  imageUrl: string;
  gallery?: string[];
  variants?: VariantOption[];
  specs?: ProductSpec[];
  stock: number;
  featured?: boolean;
  badge?: string | null;
}

export interface UpdateProductInput {
  name?: string;
  subtitle?: string;
  description?: string;
  price?: number;
  compareAtPrice?: number | null;
  categorySlug?: string;
  imageUrl?: string;
  stock?: number;
  featured?: boolean;
  badge?: string | null;
}

export interface CreateOrderInput {
  sessionId: string;
  userId?: string | null;
  customerName: string;
  customerEmail: string;
  shippingAddress: ShippingAddress;
  deliveryMethod: 'STANDARD' | 'EXPRESS';
  promoCode?: string | null;
}

export interface AdminStats {
  totalProducts: number;
  lowStockProducts: number;
  totalOrders: number;
  totalRevenue: number;
  totalSubscribers: number;
}

export interface Repository {
  readonly mode: 'postgres' | 'memory';
  init(): Promise<void>;

  // Categories
  listCategories(): Promise<(CategoryRecord & { productCount: number })[]>;

  // Products
  listProducts(filter: ProductFilter): Promise<{ items: ProductRecord[]; total: number }>;
  getProductBySlug(slug: string): Promise<ProductRecord | null>;
  getProductById(id: string): Promise<ProductRecord | null>;
  getRelatedProducts(product: ProductRecord, limit?: number): Promise<ProductRecord[]>;
  createProduct(input: CreateProductInput): Promise<ProductRecord>;
  updateProduct(id: string, input: UpdateProductInput): Promise<ProductRecord | null>;
  deleteProduct(id: string): Promise<boolean>;

  // Reviews
  listReviews(productId: string): Promise<ReviewRecord[]>;
  createReview(productId: string, authorName: string, rating: number, comment: string): Promise<ReviewRecord>;

  // Users
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  createUser(email: string, passwordHash: string, fullName: string, role?: 'CUSTOMER' | 'ADMIN'): Promise<UserRecord>;

  // Cart
  listCartItems(sessionId: string): Promise<(CartItemRecord & { product: ProductRecord })[]>;
  addToCart(sessionId: string, productId: string, quantity: number, variantName?: string | null): Promise<CartItemRecord>;
  updateCartItem(itemId: string, quantity: number): Promise<CartItemRecord | null>;
  removeCartItem(itemId: string): Promise<boolean>;
  clearCart(sessionId: string): Promise<boolean>;

  // Orders
  createOrderFromCart(input: CreateOrderInput): Promise<OrderRecord>;
  getOrderByNumber(orderNumber: string): Promise<OrderRecord | null>;
  listOrdersByUser(userId: string): Promise<OrderRecord[]>;
  listAllOrders(): Promise<OrderRecord[]>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<OrderRecord | null>;

  // Newsletter & Stats
  subscribeNewsletter(email: string): Promise<{ success: boolean; message: string }>;
  getAdminStats(): Promise<AdminStats>;
}
