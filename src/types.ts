export interface VariantOption {
  name: string;
  hex: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: 'CUSTOMER' | 'ADMIN';
  createdAt: string;
}

export interface CategoryRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
}

export interface ProductRecord {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  categorySlug: string;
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
}

export interface ReviewRecord {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface CartItemRecord {
  id: string;
  sessionId: string;
  productId: string;
  variantName: string | null;
  quantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingAddress {
  street: string;
  apartment?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export type OrderStatus = 'PROCESSING' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItemRecord {
  id: string;
  orderId: string;
  productId: string | null;
  productName: string;
  productSlug: string;
  imageUrl: string;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string | null;
  sessionId: string | null;
  customerName: string;
  customerEmail: string;
  shippingAddress: ShippingAddress;
  deliveryMethod: 'STANDARD' | 'EXPRESS';
  promoCode: string | null;
  subtotal: number;
  discount: number;
  shippingCost: number;
  tax: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  items: OrderItemRecord[];
}
