export type Role = 'CUSTOMER' | 'ADMIN';
export type ProductSort = 'FEATURED' | 'PRICE_ASC' | 'PRICE_DESC' | 'RATING' | 'NEWEST';
export type DeliveryMethod = 'STANDARD' | 'EXPRESS';
export type OrderStatus = 'PROCESSING' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface VariantOption {
  name: string;
  hex: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  productCount: number;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  categorySlug: string;
  categoryName: string;
  imageUrl: string;
  gallery: string[];
  variants: VariantOption[];
  specs: ProductSpec[];
  stock: number;
  featured: boolean;
  rating: number;
  reviewCount: number;
  badge: string | null;
  createdAt: string;
  reviews?: Review[];
  relatedProducts?: Product[];
}

export interface ProductConnection {
  items: Product[];
  total: number;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  createdAt: string;
}

export interface AuthPayload {
  token: string;
  user: User;
}

export interface CartItem {
  id: string;
  productId: string;
  variantName: string | null;
  quantity: number;
  lineTotal: number;
  product: Product;
}

export interface Cart {
  sessionId: string;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  freeShippingThreshold: number;
}

export interface ShippingAddress {
  street: string;
  apartment?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OrderItem {
  id: string;
  productId: string | null;
  productName: string;
  productSlug: string;
  imageUrl: string;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: ShippingAddress;
  deliveryMethod: DeliveryMethod;
  promoCode: string | null;
  subtotal: number;
  discount: number;
  shippingCost: number;
  tax: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  items: OrderItem[];
}

export interface AdminStats {
  totalProducts: number;
  lowStockProducts: number;
  totalOrders: number;
  totalRevenue: number;
  totalSubscribers: number;
  databaseMode: string;
}
