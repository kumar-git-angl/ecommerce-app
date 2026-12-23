export const typeDefs = `#graphql
  enum Role {
    CUSTOMER
    ADMIN
  }

  enum ProductSort {
    FEATURED
    PRICE_ASC
    PRICE_DESC
    RATING
    NEWEST
  }

  enum DeliveryMethod {
    STANDARD
    EXPRESS
  }

  enum OrderStatus {
    PROCESSING
    PACKED
    SHIPPED
    DELIVERED
    CANCELLED
  }

  type VariantOption {
    name: String!
    hex: String!
  }

  type ProductSpec {
    label: String!
    value: String!
  }

  type Category {
    id: ID!
    slug: String!
    name: String!
    description: String!
    imageUrl: String!
    sortOrder: Int!
    productCount: Int!
  }

  type Review {
    id: ID!
    productId: ID!
    authorName: String!
    rating: Int!
    comment: String!
    verifiedPurchase: Boolean!
    createdAt: String!
  }

  type Product {
    id: ID!
    slug: String!
    name: String!
    subtitle: String!
    description: String!
    price: Float!
    compareAtPrice: Float
    categorySlug: String!
    categoryName: String!
    imageUrl: String!
    gallery: [String!]!
    variants: [VariantOption!]!
    specs: [ProductSpec!]!
    stock: Int!
    featured: Boolean!
    rating: Float!
    reviewCount: Int!
    badge: String
    createdAt: String!
    reviews: [Review!]!
    relatedProducts: [Product!]!
  }

  type ProductConnection {
    items: [Product!]!
    total: Int!
  }

  type User {
    id: ID!
    email: String!
    fullName: String!
    role: Role!
    createdAt: String!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type CartItem {
    id: ID!
    productId: ID!
    variantName: String
    quantity: Int!
    lineTotal: Float!
    product: Product!
  }

  type Cart {
    sessionId: String!
    items: [CartItem!]!
    itemCount: Int!
    subtotal: Float!
    freeShippingThreshold: Float!
  }

  type ShippingAddress {
    street: String!
    apartment: String
    city: String!
    state: String!
    postalCode: String!
    country: String!
  }

  type OrderItem {
    id: ID!
    productId: ID
    productName: String!
    productSlug: String!
    imageUrl: String!
    variantName: String
    unitPrice: Float!
    quantity: Int!
    lineTotal: Float!
  }

  type Order {
    id: ID!
    orderNumber: String!
    customerName: String!
    customerEmail: String!
    shippingAddress: ShippingAddress!
    deliveryMethod: DeliveryMethod!
    promoCode: String
    subtotal: Float!
    discount: Float!
    shippingCost: Float!
    tax: Float!
    total: Float!
    status: OrderStatus!
    createdAt: String!
    items: [OrderItem!]!
  }

  type NewsletterPayload {
    success: Boolean!
    message: String!
  }

  type AdminStats {
    totalProducts: Int!
    lowStockProducts: Int!
    totalOrders: Int!
    totalRevenue: Float!
    totalSubscribers: Int!
    databaseMode: String!
  }

  input RegisterInput {
    email: String!
    password: String!
    fullName: String!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input ShippingAddressInput {
    street: String!
    apartment: String
    city: String!
    state: String!
    postalCode: String!
    country: String!
  }

  input CreateOrderInput {
    sessionId: String!
    customerName: String!
    customerEmail: String!
    shippingAddress: ShippingAddressInput!
    deliveryMethod: DeliveryMethod = STANDARD
    promoCode: String
  }

  input CreateProductInput {
    slug: String!
    name: String!
    subtitle: String!
    description: String!
    price: Float!
    compareAtPrice: Float
    categorySlug: String!
    imageUrl: String!
    stock: Int!
    featured: Boolean = false
    badge: String
  }

  input UpdateProductInput {
    name: String
    subtitle: String
    description: String
    price: Float
    compareAtPrice: Float
    categorySlug: String
    imageUrl: String
    stock: Int
    featured: Boolean
    badge: String
  }

  type Query {
    health: String!
    categories: [Category!]!
    products(
      category: String
      search: String
      sort: ProductSort
      featured: Boolean
      minPrice: Float
      maxPrice: Float
      limit: Int
      offset: Int
    ): ProductConnection!
    product(slug: String!): Product
    cart(sessionId: String!): Cart!
    me: User
    myOrders: [Order!]!
    order(orderNumber: String!): Order
    adminStats: AdminStats!
    adminOrders: [Order!]!
  }

  type Mutation {
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!

    addToCart(sessionId: String!, productId: ID!, quantity: Int = 1, variantName: String): Cart!
    updateCartItem(sessionId: String!, itemId: ID!, quantity: Int!): Cart!
    removeCartItem(sessionId: String!, itemId: ID!): Cart!
    clearCart(sessionId: String!): Cart!

    createOrder(input: CreateOrderInput!): Order!
    createReview(productId: ID!, authorName: String!, rating: Int!, comment: String!): Review!
    subscribeNewsletter(email: String!): NewsletterPayload!

    createProduct(input: CreateProductInput!): Product!
    updateProduct(id: ID!, input: UpdateProductInput!): Product!
    deleteProduct(id: ID!): Boolean!
    updateOrderStatus(id: ID!, status: OrderStatus!): Order!
  }
`;
