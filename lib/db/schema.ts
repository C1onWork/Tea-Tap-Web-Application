import { pgTable, text, timestamp, boolean, integer, decimal, json, index } from 'drizzle-orm/pg-core'

// --- Better Auth required tables -------------------------------------------
// Column names are camelCase to match Better Auth's defaults. Do not rename.

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

// --- TeaTAP App Tables -------------------------------------------

// Customer roles: 'customer', 'cashier', 'inventory_manager', 'admin'
export const userRole = pgTable('userRole', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  role: text('role').notNull().default('customer'), // customer, cashier, inventory_manager, admin
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

// Product catalog
export const product = pgTable('product', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(), // Seller/Admin who created it
  name: text('name').notNull(),
  description: text('description'),
  category: text('category').notNull(), // tea, snacks, beverages, etc.
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  cost: decimal('cost', { precision: 10, scale: 2 }), // For profit calculations
  image: text('image'), // URL from Blob storage
  sku: text('sku'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
}, (table) => ({
  userIdx: index('product_user_idx').on(table.userId),
  categoryIdx: index('product_category_idx').on(table.category),
}))

// Inventory tracking
export const inventory = pgTable('inventory', {
  id: text('id').primaryKey(),
  productId: text('productId').notNull(),
  quantity: integer('quantity').notNull().default(0),
  lowStockThreshold: integer('lowStockThreshold').notNull().default(10),
  lastRestocked: timestamp('lastRestocked'),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
}, (table) => ({
  productIdx: index('inventory_product_idx').on(table.productId),
}))

// Shopping cart
export const cart = pgTable('cart', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  productId: text('productId').notNull(),
  quantity: integer('quantity').notNull().default(1),
  addedAt: timestamp('addedAt').notNull().defaultNow(),
}, (table) => ({
  userIdx: index('cart_user_idx').on(table.userId),
}))

// Orders
export const order = pgTable('order', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  orderNumber: text('orderNumber').notNull().unique(),
  status: text('status').notNull().default('pending'), // pending, paid, shipped, delivered, cancelled
  subtotal: decimal('subtotal', { precision: 10, scale: 2 }).notNull(),
  tax: decimal('tax', { precision: 10, scale: 2 }).notNull().default('0'),
  total: decimal('total', { precision: 10, scale: 2 }).notNull(),
  paymentMethod: text('paymentMethod'), // 'card', 'cash', 'online'
  transactionId: text('transactionId'),
  shippingAddress: json('shippingAddress'),
  notes: text('notes'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
}, (table) => ({
  userIdx: index('order_user_idx').on(table.userId),
  statusIdx: index('order_status_idx').on(table.status),
}))

// Order items (line items)
export const orderItem = pgTable('orderItem', {
  id: text('id').primaryKey(),
  orderId: text('orderId').notNull(),
  productId: text('productId').notNull(),
  productName: text('productName').notNull(),
  quantity: integer('quantity').notNull(),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  subtotal: decimal('subtotal', { precision: 10, scale: 2 }).notNull(),
}, (table) => ({
  orderIdx: index('orderItem_order_idx').on(table.orderId),
}))

// Loyalty program
export const loyaltyMember = pgTable('loyaltyMember', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull().unique(),
  points: integer('points').notNull().default(0),
  tier: text('tier').notNull().default('bronze'), // bronze, silver, gold, platinum
  totalSpent: decimal('totalSpent', { precision: 10, scale: 2 }).notNull().default('0'),
  joinedAt: timestamp('joinedAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
}, (table) => ({
  userIdx: index('loyaltyMember_user_idx').on(table.userId),
}))

// Coupons/Discounts
export const coupon = pgTable('coupon', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  description: text('description'),
  discountType: text('discountType').notNull(), // 'percentage', 'fixed'
  discountValue: decimal('discountValue', { precision: 10, scale: 2 }).notNull(),
  maxUses: integer('maxUses'),
  usesCount: integer('usesCount').notNull().default(0),
  expiresAt: timestamp('expiresAt'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
}, (table) => ({
  activeIdx: index('coupon_active_idx').on(table.active),
}))

// POS sessions/transactions
export const posSession = pgTable('posSession', {
  id: text('id').primaryKey(),
  cashierId: text('cashierId').notNull(), // User who opened session
  openedAt: timestamp('openedAt').notNull().defaultNow(),
  closedAt: timestamp('closedAt'),
  startingCash: decimal('startingCash', { precision: 10, scale: 2 }),
  endingCash: decimal('endingCash', { precision: 10, scale: 2 }),
  totalSales: decimal('totalSales', { precision: 10, scale: 2 }).notNull().default('0'),
}, (table) => ({
  cashierIdx: index('posSession_cashier_idx').on(table.cashierId),
}))

// Inventory adjustments/restocks
export const inventoryLog = pgTable('inventoryLog', {
  id: text('id').primaryKey(),
  productId: text('productId').notNull(),
  userId: text('userId').notNull(), // Who made the adjustment
  type: text('type').notNull(), // 'restock', 'adjustment', 'sale', 'damage'
  quantityChange: integer('quantityChange').notNull(),
  reason: text('reason'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
}, (table) => ({
  productIdx: index('inventoryLog_product_idx').on(table.productId),
  userIdx: index('inventoryLog_user_idx').on(table.userId),
}))

// Customer reviews
export const review = pgTable('review', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  productId: text('productId').notNull(),
  rating: integer('rating').notNull(), // 1-5
  comment: text('comment'),
  helpful: integer('helpful').notNull().default(0),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
}, (table) => ({
  userIdx: index('review_user_idx').on(table.userId),
  productIdx: index('review_product_idx').on(table.productId),
}))

// Analytics/metrics snapshots
export const analyticsSnapshot = pgTable('analyticsSnapshot', {
  id: text('id').primaryKey(),
  date: timestamp('date').notNull().defaultNow(),
  totalRevenue: decimal('totalRevenue', { precision: 10, scale: 2 }).notNull().default('0'),
  totalOrders: integer('totalOrders').notNull().default(0),
  totalCustomers: integer('totalCustomers').notNull().default(0),
  topProduct: text('topProduct'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
}, (table) => ({
  dateIdx: index('analyticsSnapshot_date_idx').on(table.date),
}))

// Notifications
export const notification = pgTable('notification', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  type: text('type').notNull(), // 'order', 'stock', 'promo', 'loyalty'
  title: text('title').notNull(),
  message: text('message').notNull(),
  read: boolean('read').notNull().default(false),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
}, (table) => ({
  userIdx: index('notification_user_idx').on(table.userId),
  readIdx: index('notification_read_idx').on(table.read),
}))
