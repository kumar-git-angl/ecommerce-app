import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { GraphQLError } from 'graphql';
import type { Repository } from '../db/repository.types.js';
import type { OrderStatus, ProductRecord, UserRecord } from '../types.js';

export interface GraphQLContext {
  repo: Repository;
  user: UserRecord | null;
}

const FREE_SHIPPING_THRESHOLD = 150;

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'solis-dev-secret-change-in-production-2026';
}

function signToken(user: UserRecord): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, getJwtSecret(), {
    expiresIn: '7d',
  });
}

export function extractTokenUserId(authHeader?: string): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const payload = jwt.verify(token, getJwtSecret()) as { sub?: string };
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

function requireAuth(ctx: GraphQLContext): UserRecord {
  if (!ctx.user) {
    throw new GraphQLError('Authentication required.', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  return ctx.user;
}

function requireAdmin(ctx: GraphQLContext): UserRecord {
  const user = requireAuth(ctx);
  if (user.role !== 'ADMIN') {
    throw new GraphQLError('Admin privileges required.', {
      extensions: { code: 'FORBIDDEN' },
    });
  }
  return user;
}

async function buildCartResponse(repo: Repository, sessionId: string) {
  const rows = await repo.listCartItems(sessionId);
  const items = rows.map((row) => ({
    id: row.id,
    productId: row.productId,
    variantName: row.variantName,
    quantity: row.quantity,
    lineTotal: Number((row.product.price * row.quantity).toFixed(2)),
    product: row.product,
  }));
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = Number(items.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2));
  return {
    sessionId,
    items,
    itemCount,
    subtotal,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
  };
}

export const resolvers = {
  Product: {
    categoryName: async (parent: ProductRecord, _args: unknown, ctx: GraphQLContext) => {
      const categories = await ctx.repo.listCategories();
      return categories.find((c) => c.slug === parent.categorySlug)?.name ?? parent.categorySlug;
    },
    reviews: (parent: ProductRecord, _args: unknown, ctx: GraphQLContext) => {
      return ctx.repo.listReviews(parent.id);
    },
    relatedProducts: (parent: ProductRecord, _args: unknown, ctx: GraphQLContext) => {
      return ctx.repo.getRelatedProducts(parent, 4);
    },
  },

  Query: {
    health: (_p: unknown, _a: unknown, ctx: GraphQLContext) => `ok:${ctx.repo.mode}`,
    categories: (_p: unknown, _a: unknown, ctx: GraphQLContext) => ctx.repo.listCategories(),
    products: (
      _p: unknown,
      args: {
        category?: string | null;
        search?: string | null;
        sort?: 'FEATURED' | 'PRICE_ASC' | 'PRICE_DESC' | 'RATING' | 'NEWEST' | null;
        featured?: boolean | null;
        minPrice?: number | null;
        maxPrice?: number | null;
        limit?: number | null;
        offset?: number | null;
      },
      ctx: GraphQLContext
    ) => ctx.repo.listProducts(args),
    product: (_p: unknown, args: { slug: string }, ctx: GraphQLContext) => ctx.repo.getProductBySlug(args.slug),
    cart: (_p: unknown, args: { sessionId: string }, ctx: GraphQLContext) =>
      buildCartResponse(ctx.repo, args.sessionId),
    me: (_p: unknown, _a: unknown, ctx: GraphQLContext) => ctx.user,
    myOrders: (_p: unknown, _a: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      return ctx.repo.listOrdersByUser(user.id);
    },
    order: (_p: unknown, args: { orderNumber: string }, ctx: GraphQLContext) =>
      ctx.repo.getOrderByNumber(args.orderNumber),
    adminStats: async (_p: unknown, _a: unknown, ctx: GraphQLContext) => {
      requireAdmin(ctx);
      const stats = await ctx.repo.getAdminStats();
      return { ...stats, databaseMode: ctx.repo.mode };
    },
    adminOrders: (_p: unknown, _a: unknown, ctx: GraphQLContext) => {
      requireAdmin(ctx);
      return ctx.repo.listAllOrders();
    },
  },

  Mutation: {
    register: async (
      _p: unknown,
      args: { input: { email: string; password: string; fullName: string } },
      ctx: GraphQLContext
    ) => {
      const email = args.input.email.trim().toLowerCase();
      if (!email || !email.includes('@')) {
        throw new GraphQLError('Please provide a valid email address.', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }
      if (!args.input.password || args.input.password.length < 6) {
        throw new GraphQLError('Password must be at least 6 characters.', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }
      const existing = await ctx.repo.findUserByEmail(email);
      if (existing) {
        throw new GraphQLError('An account with this email already exists.', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }
      const passwordHash = await bcrypt.hash(args.input.password, 10);
      const user = await ctx.repo.createUser(email, passwordHash, args.input.fullName);
      return { token: signToken(user), user };
    },

    login: async (
      _p: unknown,
      args: { input: { email: string; password: string } },
      ctx: GraphQLContext
    ) => {
      const user = await ctx.repo.findUserByEmail(args.input.email);
      if (!user) {
        throw new GraphQLError('Invalid email or password.', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }
      const valid = await bcrypt.compare(args.input.password, user.passwordHash);
      if (!valid) {
        throw new GraphQLError('Invalid email or password.', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }
      return { token: signToken(user), user };
    },

    addToCart: async (
      _p: unknown,
      args: { sessionId: string; productId: string; quantity?: number; variantName?: string | null },
      ctx: GraphQLContext
    ) => {
      await ctx.repo.addToCart(args.sessionId, args.productId, args.quantity ?? 1, args.variantName);
      return buildCartResponse(ctx.repo, args.sessionId);
    },

    updateCartItem: async (
      _p: unknown,
      args: { sessionId: string; itemId: string; quantity: number },
      ctx: GraphQLContext
    ) => {
      await ctx.repo.updateCartItem(args.itemId, args.quantity);
      return buildCartResponse(ctx.repo, args.sessionId);
    },

    removeCartItem: async (
      _p: unknown,
      args: { sessionId: string; itemId: string },
      ctx: GraphQLContext
    ) => {
      await ctx.repo.removeCartItem(args.itemId);
      return buildCartResponse(ctx.repo, args.sessionId);
    },

    clearCart: async (_p: unknown, args: { sessionId: string }, ctx: GraphQLContext) => {
      await ctx.repo.clearCart(args.sessionId);
      return buildCartResponse(ctx.repo, args.sessionId);
    },

    createOrder: async (
      _p: unknown,
      args: {
        input: {
          sessionId: string;
          customerName: string;
          customerEmail: string;
          shippingAddress: {
            street: string;
            apartment?: string | null;
            city: string;
            state: string;
            postalCode: string;
            country: string;
          };
          deliveryMethod?: 'STANDARD' | 'EXPRESS';
          promoCode?: string | null;
        };
      },
      ctx: GraphQLContext
    ) => {
      return ctx.repo.createOrderFromCart({
        ...args.input,
        deliveryMethod: args.input.deliveryMethod ?? 'STANDARD',
        userId: ctx.user?.id ?? null,
      });
    },

    createReview: async (
      _p: unknown,
      args: { productId: string; authorName: string; rating: number; comment: string },
      ctx: GraphQLContext
    ) => {
      if (!args.authorName.trim() || !args.comment.trim()) {
        throw new GraphQLError('Name and review comment are required.', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }
      return ctx.repo.createReview(args.productId, args.authorName, args.rating, args.comment);
    },

    subscribeNewsletter: (_p: unknown, args: { email: string }, ctx: GraphQLContext) =>
      ctx.repo.subscribeNewsletter(args.email),

    createProduct: async (
      _p: unknown,
      args: {
        input: {
          slug: string;
          name: string;
          subtitle: string;
          description: string;
          price: number;
          compareAtPrice?: number | null;
          categorySlug: string;
          imageUrl: string;
          stock: number;
          featured?: boolean;
          badge?: string | null;
        };
      },
      ctx: GraphQLContext
    ) => {
      requireAdmin(ctx);
      return ctx.repo.createProduct(args.input);
    },

    updateProduct: async (
      _p: unknown,
      args: {
        id: string;
        input: {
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
        };
      },
      ctx: GraphQLContext
    ) => {
      requireAdmin(ctx);
      const updated = await ctx.repo.updateProduct(args.id, args.input);
      if (!updated) {
        throw new GraphQLError('Product not found.', { extensions: { code: 'NOT_FOUND' } });
      }
      return updated;
    },

    deleteProduct: async (_p: unknown, args: { id: string }, ctx: GraphQLContext) => {
      requireAdmin(ctx);
      return ctx.repo.deleteProduct(args.id);
    },

    updateOrderStatus: async (
      _p: unknown,
      args: { id: string; status: OrderStatus },
      ctx: GraphQLContext
    ) => {
      requireAdmin(ctx);
      const updated = await ctx.repo.updateOrderStatus(args.id, args.status);
      if (!updated) {
        throw new GraphQLError('Order not found.', { extensions: { code: 'NOT_FOUND' } });
      }
      return updated;
    },
  },
};
