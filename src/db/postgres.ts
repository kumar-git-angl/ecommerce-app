import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { getPool } from "./pool.js";
import { SEED_CATEGORIES, SEED_PRODUCTS, SEED_REVIEWS } from "./seedData.js";
import type {
  AdminStats,
  CreateOrderInput,
  CreateProductInput,
  ProductFilter,
  Repository,
  UpdateProductInput,
} from "./repository.types.js";
import type {
  CartItemRecord,
  CategoryRecord,
  OrderItemRecord,
  OrderRecord,
  OrderStatus,
  ProductRecord,
  ReviewRecord,
  UserRecord,
} from "../types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function genOrderNumber(): string {
  return `SOL-${crypto.randomInt(100000, 999999)}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProduct(row: any): ProductRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    description: row.description,
    price: Number(row.price),
    compareAtPrice:
      row.compare_at_price != null ? Number(row.compare_at_price) : null,
    categorySlug: row.category_slug,
    imageUrl: row.image_url,
    gallery: Array.isArray(row.gallery) ? row.gallery : [],
    variants: Array.isArray(row.variants) ? row.variants : [],
    specs: Array.isArray(row.specs) ? row.specs : [],
    stock: Number(row.stock),
    featured: Boolean(row.featured),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    badge: row.badge ?? null,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOrder(row: any, items: OrderItemRecord[]): OrderRecord {
  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id ?? null,
    sessionId: row.session_id ?? null,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    shippingAddress: row.shipping_address,
    deliveryMethod: row.delivery_method,
    promoCode: row.promo_code ?? null,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    shippingCost: Number(row.shipping_cost),
    tax: Number(row.tax),
    total: Number(row.total),
    status: row.status as OrderStatus,
    createdAt: new Date(row.created_at).toISOString(),
    items,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOrderItem(row: any): OrderItemRecord {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id ?? null,
    productName: row.product_name,
    productSlug: row.product_slug,
    imageUrl: row.image_url,
    variantName: row.variant_name ?? null,
    unitPrice: Number(row.unit_price),
    quantity: Number(row.quantity),
    lineTotal: Number(row.line_total),
  };
}

export class PostgresRepository implements Repository {
  readonly mode = "postgres" as const;

  async init(): Promise<void> {
    const pool = getPool();
    const schemaPath = path.join(process.cwd(), "src/db/schema.sql");
    const schemaSql = await fs.readFile(schemaPath, "utf-8");
    await pool.query(schemaSql);

    // Seed only when empty
    const { rows } = await pool.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM categories",
    );
    if (Number(rows[0]?.count ?? 0) === 0) {
      await this.seed();
    }
  }

  async seed(): Promise<void> {
    const pool = getPool();

    for (const c of SEED_CATEGORIES) {
      await pool.query(
        `INSERT INTO categories (slug, name, description, image_url, sort_order)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (slug) DO NOTHING`,
        [c.slug, c.name, c.description, c.imageUrl, c.sortOrder],
      );
    }

    for (const p of SEED_PRODUCTS) {
      const inserted = await pool.query<{ id: string }>(
        `INSERT INTO products (
           slug, name, subtitle, description, price, compare_at_price,
           category_slug, image_url, gallery, variants, specs,
           stock, featured, rating, review_count, badge
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11::jsonb,$12,$13,$14,$15,$16)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [
          p.slug,
          p.name,
          p.subtitle,
          p.description,
          p.price,
          p.compareAtPrice,
          p.categorySlug,
          p.imageUrl,
          JSON.stringify(p.gallery),
          JSON.stringify(p.variants),
          JSON.stringify(p.specs),
          p.stock,
          p.featured,
          p.rating,
          p.reviewCount,
          p.badge,
        ],
      );
      const productId = inserted.rows[0]?.id;
      const reviews = SEED_REVIEWS[p.slug];
      if (productId && reviews) {
        const existingCount = await pool.query<{ count: string }>(
          "SELECT COUNT(*)::text AS count FROM reviews WHERE product_id = $1",
          [productId],
        );
        if (Number(existingCount.rows[0]?.count ?? 0) === 0) {
          for (const r of reviews) {
            await pool.query(
              `INSERT INTO reviews (product_id, author_name, rating, comment, verified_purchase)
               VALUES ($1, $2, $3, $4, $5)`,
              [
                productId,
                r.authorName,
                r.rating,
                r.comment,
                r.verifiedPurchase,
              ],
            );
          }
        }
      }
    }

    const adminHash = await bcrypt.hash("Admin1234!", 10);
    const demoHash = await bcrypt.hash("Demo1234!", 10);
    await pool.query(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES ($1, $2, $3, 'ADMIN'), ($4, $5, $6, 'CUSTOMER')
       ON CONFLICT (email) DO NOTHING`,
      [
        "admin@solis.shop",
        adminHash,
        "Solis Studio Admin",
        "demo@solis.shop",
        demoHash,
        "Alex Mercer",
      ],
    );
  }

  async listCategories(): Promise<
    (CategoryRecord & { productCount: number })[]
  > {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT c.id, c.slug, c.name, c.description, c.image_url, c.sort_order,
              COUNT(p.id)::int AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_slug = c.slug
       GROUP BY c.id
       ORDER BY c.sort_order ASC`,
    );
    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      description: r.description,
      imageUrl: r.image_url,
      sortOrder: Number(r.sort_order),
      productCount: Number(r.product_count),
    }));
  }

  async listProducts(filter: ProductFilter) {
    const pool = getPool();
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.category && filter.category !== "all") {
      params.push(filter.category);
      conditions.push(`category_slug = $${params.length}`);
    }
    if (filter.featured === true) {
      conditions.push("featured = TRUE");
    }
    if (typeof filter.minPrice === "number") {
      params.push(filter.minPrice);
      conditions.push(`price >= $${params.length}`);
    }
    if (typeof filter.maxPrice === "number") {
      params.push(filter.maxPrice);
      conditions.push(`price <= $${params.length}`);
    }
    if (filter.search && filter.search.trim()) {
      params.push(`%${filter.search.trim()}%`);
      const idx = params.length;
      conditions.push(
        `(name ILIKE $${idx} OR subtitle ILIKE $${idx} OR description ILIKE $${idx} OR category_slug ILIKE $${idx})`,
      );
    }

    const where =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    let orderBy = "ORDER BY featured DESC, review_count DESC, created_at DESC";
    switch (filter.sort) {
      case "PRICE_ASC":
        orderBy = "ORDER BY price ASC";
        break;
      case "PRICE_DESC":
        orderBy = "ORDER BY price DESC";
        break;
      case "RATING":
        orderBy = "ORDER BY rating DESC, review_count DESC";
        break;
      case "NEWEST":
        orderBy = "ORDER BY created_at DESC";
        break;
    }

    const countRes = await pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM products ${where}`,
      params,
    );
    const total = Number(countRes.rows[0]?.count ?? 0);

    const limit = filter.limit && filter.limit > 0 ? filter.limit : 50;
    const offset = Math.max(0, filter.offset ?? 0);
    const listParams = [...params, limit, offset];
    const { rows } = await pool.query(
      `SELECT * FROM products ${where} ${orderBy} LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams,
    );

    return { items: rows.map(mapProduct), total };
  }

  async getProductBySlug(slug: string) {
    const { rows } = await getPool().query(
      "SELECT * FROM products WHERE slug = $1 LIMIT 1",
      [slug],
    );
    return rows[0] ? mapProduct(rows[0]) : null;
  }

  async getProductById(id: string) {
    const { rows } = await getPool().query(
      "SELECT * FROM products WHERE id = $1 LIMIT 1",
      [id],
    );
    return rows[0] ? mapProduct(rows[0]) : null;
  }

  async getRelatedProducts(product: ProductRecord, limit = 4) {
    const { rows } = await getPool().query(
      `SELECT * FROM products
       WHERE id <> $1
       ORDER BY (category_slug = $2) DESC, featured DESC, review_count DESC
       LIMIT $3`,
      [product.id, product.categorySlug, limit],
    );
    return rows.map(mapProduct);
  }

  async createProduct(input: CreateProductInput) {
    const gallery = input.gallery?.length ? input.gallery : [input.imageUrl];
    const { rows } = await getPool().query(
      `INSERT INTO products (
         slug, name, subtitle, description, price, compare_at_price,
         category_slug, image_url, gallery, variants, specs, stock, featured, badge
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11::jsonb,$12,$13,$14)
       RETURNING *`,
      [
        input.slug,
        input.name,
        input.subtitle,
        input.description,
        input.price,
        input.compareAtPrice ?? null,
        input.categorySlug,
        input.imageUrl,
        JSON.stringify(gallery),
        JSON.stringify(input.variants ?? []),
        JSON.stringify(input.specs ?? []),
        input.stock,
        Boolean(input.featured),
        input.badge ?? null,
      ],
    );
    return mapProduct(rows[0]);
  }

  async updateProduct(id: string, input: UpdateProductInput) {
    const current = await this.getProductById(id);
    if (!current) return null;
    const { rows } = await getPool().query(
      `UPDATE products
       SET name = $2,
           subtitle = $3,
           description = $4,
           price = $5,
           compare_at_price = $6,
           category_slug = $7,
           image_url = $8,
           stock = $9,
           featured = $10,
           badge = $11
       WHERE id = $1
       RETURNING *`,
      [
        id,
        input.name ?? current.name,
        input.subtitle ?? current.subtitle,
        input.description ?? current.description,
        input.price ?? current.price,
        input.compareAtPrice !== undefined
          ? input.compareAtPrice
          : current.compareAtPrice,
        input.categorySlug ?? current.categorySlug,
        input.imageUrl ?? current.imageUrl,
        input.stock ?? current.stock,
        input.featured ?? current.featured,
        input.badge !== undefined ? input.badge : current.badge,
      ],
    );
    return rows[0] ? mapProduct(rows[0]) : null;
  }

  async deleteProduct(id: string) {
    const res = await getPool().query("DELETE FROM products WHERE id = $1", [
      id,
    ]);
    return (res.rowCount ?? 0) > 0;
  }

  async listReviews(productId: string): Promise<ReviewRecord[]> {
    const { rows } = await getPool().query(
      "SELECT * FROM reviews WHERE product_id = $1 ORDER BY created_at DESC",
      [productId],
    );
    return rows.map((r) => ({
      id: r.id,
      productId: r.product_id,
      authorName: r.author_name,
      rating: Number(r.rating),
      comment: r.comment,
      verifiedPurchase: Boolean(r.verified_purchase),
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }

  async createReview(
    productId: string,
    authorName: string,
    rating: number,
    comment: string,
  ): Promise<ReviewRecord> {
    const pool = getPool();
    const clampedRating = Math.min(5, Math.max(1, Math.round(rating)));
    const { rows } = await pool.query(
      `INSERT INTO reviews (product_id, author_name, rating, comment, verified_purchase)
       VALUES ($1, $2, $3, $4, TRUE)
       RETURNING *`,
      [productId, authorName.trim(), clampedRating, comment.trim()],
    );
    await pool.query(
      `UPDATE products
       SET rating = ROUND(((rating * review_count + $2)::numeric / (review_count + 1)), 2),
           review_count = review_count + 1
       WHERE id = $1`,
      [productId, clampedRating],
    );
    const r = rows[0];
    return {
      id: r.id,
      productId: r.product_id,
      authorName: r.author_name,
      rating: Number(r.rating),
      comment: r.comment,
      verifiedPurchase: Boolean(r.verified_purchase),
      createdAt: new Date(r.created_at).toISOString(),
    };
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const { rows } = await getPool().query(
      "SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1",
      [email.trim()],
    );
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id,
      email: r.email,
      passwordHash: r.password_hash,
      fullName: r.full_name,
      role: r.role,
      createdAt: new Date(r.created_at).toISOString(),
    };
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    const { rows } = await getPool().query(
      "SELECT * FROM users WHERE id = $1 LIMIT 1",
      [id],
    );
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id,
      email: r.email,
      passwordHash: r.password_hash,
      fullName: r.full_name,
      role: r.role,
      createdAt: new Date(r.created_at).toISOString(),
    };
  }

  async createUser(
    email: string,
    passwordHash: string,
    fullName: string,
    role: "CUSTOMER" | "ADMIN" = "CUSTOMER",
  ) {
    const { rows } = await getPool().query(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [email.trim().toLowerCase(), passwordHash, fullName.trim(), role],
    );
    const r = rows[0];
    return {
      id: r.id,
      email: r.email,
      passwordHash: r.password_hash,
      fullName: r.full_name,
      role: r.role,
      createdAt: new Date(r.created_at).toISOString(),
    };
  }

  async listCartItems(
    sessionId: string,
  ): Promise<(CartItemRecord & { product: ProductRecord })[]> {
    const { rows } = await getPool().query(
      `SELECT c.id AS cart_id, c.session_id, c.product_id, c.variant_name, c.quantity,
              c.created_at AS cart_created_at, c.updated_at AS cart_updated_at,
              p.*
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.session_id = $1
       ORDER BY c.created_at ASC`,
      [sessionId],
    );
    return rows.map((r) => ({
      id: r.cart_id,
      sessionId: r.session_id,
      productId: r.product_id,
      variantName: r.variant_name ?? null,
      quantity: Number(r.quantity),
      createdAt: new Date(r.cart_created_at).toISOString(),
      updatedAt: new Date(r.cart_updated_at).toISOString(),
      product: mapProduct(r),
    }));
  }

  async addToCart(
    sessionId: string,
    productId: string,
    quantity: number,
    variantName?: string | null,
  ): Promise<CartItemRecord> {
    const product = await this.getProductById(productId);
    if (!product) throw new Error("Product not found");
    const normalizedVariant = variantName ?? product.variants[0]?.name ?? "";
    const { rows } = await getPool().query(
      `INSERT INTO cart_items (session_id, product_id, variant_name, quantity)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (session_id, product_id, variant_name)
       DO UPDATE SET quantity = LEAST($5, cart_items.quantity + EXCLUDED.quantity), updated_at = NOW()
       RETURNING *`,
      [
        sessionId,
        productId,
        normalizedVariant,
        Math.max(1, quantity),
        product.stock || 99,
      ],
    );
    const r = rows[0];
    return {
      id: r.id,
      sessionId: r.session_id,
      productId: r.product_id,
      variantName: r.variant_name || null,
      quantity: Number(r.quantity),
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }

  async updateCartItem(
    itemId: string,
    quantity: number,
  ): Promise<CartItemRecord | null> {
    if (quantity <= 0) {
      await this.removeCartItem(itemId);
      return null;
    }
    const { rows } = await getPool().query(
      `UPDATE cart_items SET quantity = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [itemId, quantity],
    );
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id,
      sessionId: r.session_id,
      productId: r.product_id,
      variantName: r.variant_name || null,
      quantity: Number(r.quantity),
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }

  async removeCartItem(itemId: string) {
    const res = await getPool().query("DELETE FROM cart_items WHERE id = $1", [
      itemId,
    ]);
    return (res.rowCount ?? 0) > 0;
  }

  async clearCart(sessionId: string) {
    await getPool().query("DELETE FROM cart_items WHERE session_id = $1", [
      sessionId,
    ]);
    return true;
  }

  async createOrderFromCart(input: CreateOrderInput): Promise<OrderRecord> {
    const pool = getPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const cartRes = await client.query(
        `SELECT c.product_id, c.variant_name, c.quantity, p.name, p.slug, p.image_url, p.price, p.stock
         FROM cart_items c
         JOIN products p ON p.id = c.product_id
         WHERE c.session_id = $1
         FOR UPDATE`,
        [input.sessionId],
      );
      if (cartRes.rows.length === 0) {
        throw new Error("Your cart is empty.");
      }

      const subtotal = cartRes.rows.reduce(
        (sum, r) => sum + Number(r.price) * Number(r.quantity),
        0,
      );
      const promo = input.promoCode?.trim().toUpperCase() || null;
      const discount =
        promo === "WELCOME10" ? Number((subtotal * 0.1).toFixed(2)) : 0;
      const discountedSubtotal = Math.max(0, subtotal - discount);
      const shippingCost =
        input.deliveryMethod === "EXPRESS"
          ? 18
          : discountedSubtotal >= 150
            ? 0
            : 12;
      const tax = Number((discountedSubtotal * 0.08).toFixed(2));
      const total = Number(
        (discountedSubtotal + shippingCost + tax).toFixed(2),
      );

      const orderRes = await client.query(
        `INSERT INTO orders (
           order_number, user_id, session_id, customer_name, customer_email,
           shipping_address, delivery_method, promo_code,
           subtotal, discount, shipping_cost, tax, total, status
         )
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,'PROCESSING')
         RETURNING *`,
        [
          genOrderNumber(),
          input.userId ?? null,
          input.sessionId,
          input.customerName.trim(),
          input.customerEmail.trim().toLowerCase(),
          JSON.stringify(input.shippingAddress),
          input.deliveryMethod,
          discount > 0 ? promo : null,
          Number(subtotal.toFixed(2)),
          discount,
          shippingCost,
          tax,
          total,
        ],
      );
      const orderRow = orderRes.rows[0];
      const items: OrderItemRecord[] = [];

      for (const r of cartRes.rows) {
        const lineTotal = Number(
          (Number(r.price) * Number(r.quantity)).toFixed(2),
        );
        const itemRes = await client.query(
          `INSERT INTO order_items (
             order_id, product_id, product_name, product_slug, image_url,
             variant_name, unit_price, quantity, line_total
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           RETURNING *`,
          [
            orderRow.id,
            r.product_id,
            r.name,
            r.slug,
            r.image_url,
            r.variant_name || null,
            r.price,
            r.quantity,
            lineTotal,
          ],
        );
        items.push(mapOrderItem(itemRes.rows[0]));
        await client.query(
          "UPDATE products SET stock = GREATEST(0, stock - $2) WHERE id = $1",
          [r.product_id, r.quantity],
        );
      }

      await client.query("DELETE FROM cart_items WHERE session_id = $1", [
        input.sessionId,
      ]);
      await client.query("COMMIT");
      return mapOrder(orderRow, items);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  private async attachOrderItems(
    orderRows: Record<string, unknown>[],
  ): Promise<OrderRecord[]> {
    if (orderRows.length === 0) return [];
    const ids = orderRows.map((o) => o.id as string);
    const { rows } = await getPool().query(
      "SELECT * FROM order_items WHERE order_id = ANY($1::uuid[])",
      [ids],
    );
    const map = new Map<string, OrderItemRecord[]>();
    for (const r of rows) {
      const item = mapOrderItem(r);
      const list = map.get(item.orderId) ?? [];
      list.push(item);
      map.set(item.orderId, list);
    }
    return orderRows.map((o) => mapOrder(o, map.get(o.id as string) ?? []));
  }

  async getOrderByNumber(orderNumber: string) {
    const { rows } = await getPool().query(
      "SELECT * FROM orders WHERE UPPER(order_number) = UPPER($1) LIMIT 1",
      [orderNumber.trim()],
    );
    const orders = await this.attachOrderItems(rows);
    return orders[0] ?? null;
  }

  async listOrdersByUser(userId: string) {
    const { rows } = await getPool().query(
      "SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC",
      [userId],
    );
    return this.attachOrderItems(rows);
  }

  async listAllOrders() {
    const { rows } = await getPool().query(
      "SELECT * FROM orders ORDER BY created_at DESC",
    );
    return this.attachOrderItems(rows);
  }

  async updateOrderStatus(id: string, status: OrderStatus) {
    const { rows } = await getPool().query(
      "UPDATE orders SET status = $2 WHERE id = $1 RETURNING *",
      [id, status],
    );
    if (!rows[0]) return null;
    const orders = await this.attachOrderItems(rows);
    return orders[0] ?? null;
  }

  async subscribeNewsletter(email: string) {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !normalized.includes("@")) {
      return { success: false, message: "Please enter a valid email address." };
    }
    const res = await getPool().query(
      `INSERT INTO newsletter_subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING`,
      [normalized],
    );
    if ((res.rowCount ?? 0) === 0) {
      return {
        success: true,
        message: "You are already subscribed to Solis dispatches.",
      };
    }
    return {
      success: true,
      message: "Welcome to Solis. Use code WELCOME10 for 10% off.",
    };
  }

  async getAdminStats(): Promise<AdminStats> {
    const pool = getPool();
    const [prodRes, orderRes, subRes] = await Promise.all([
      pool.query<{ total: string; low_stock: string }>(
        "SELECT COUNT(*)::text AS total, COUNT(*) FILTER (WHERE stock <= 10)::text AS low_stock FROM products",
      ),
      pool.query<{ total: string; revenue: string }>(
        "SELECT COUNT(*)::text AS total, COALESCE(SUM(total) FILTER (WHERE status <> 'CANCELLED'), 0)::text AS revenue FROM orders",
      ),
      pool.query<{ total: string }>(
        "SELECT COUNT(*)::text AS total FROM newsletter_subscribers",
      ),
    ]);
    return {
      totalProducts: Number(prodRes.rows[0]?.total ?? 0),
      lowStockProducts: Number(prodRes.rows[0]?.low_stock ?? 0),
      totalOrders: Number(orderRes.rows[0]?.total ?? 0),
      totalRevenue: Number(Number(orderRes.rows[0]?.revenue ?? 0).toFixed(2)),
      totalSubscribers: Number(subRes.rows[0]?.total ?? 0),
    };
  }
}
