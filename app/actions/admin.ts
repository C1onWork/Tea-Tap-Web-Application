'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import {
  product,
  inventory,
  userRole,
  order,
  orderItem,
  analyticsSnapshot,
  inventoryLog,
} from '@/lib/db/schema'
import { eq, and, desc, gte, lte, between } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import crypto from 'crypto'
import Decimal from 'decimal.js'

async function checkAdminRole() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  
  const role = await db
    .select()
    .from(userRole)
    .where(and(eq(userRole.userId, session.user.id), eq(userRole.role, 'admin')))
    .then(res => res[0])

  if (!role) throw new Error('Admin access required')
  return session.user.id
}

export async function updateInventory(productId: string, newQuantity: number, reason?: string) {
  const userId = await checkAdminRole()

  const inv = await db
    .select()
    .from(inventory)
    .where(eq(inventory.productId, productId))
    .then(res => res[0])

  if (!inv) throw new Error('Inventory not found')

  const quantityChange = newQuantity - inv.quantity

  await db.update(inventory).set({
    quantity: newQuantity,
    updatedAt: new Date(),
  }).where(eq(inventory.id, inv.id))

  // Log the change
  const logId = `invlog_${crypto.randomBytes(12).toString('hex')}`
  await db.insert(inventoryLog).values({
    id: logId,
    productId,
    userId,
    type: reason || 'adjustment',
    quantityChange,
    reason,
  })

  revalidatePath('/admin')
}

export async function getLowStockProducts() {
  await checkAdminRole()

  const lowStockProducts = await db
    .select({
      id: product.id,
      name: product.name,
      category: product.category,
      quantity: inventory.quantity,
      threshold: inventory.lowStockThreshold,
    })
    .from(product)
    .innerJoin(inventory, eq(product.id, inventory.productId))
    .where(eq(inventory.quantity, lte(inventory.lowStockThreshold)))
    .orderBy(inventory.quantity)

  return lowStockProducts
}

export async function getAnalytics(startDate?: Date, endDate?: Date) {
  await checkAdminRole()

  const conditions = []
  if (startDate && endDate) {
    conditions.push(between(analyticsSnapshot.date, startDate, endDate))
  }

  const snapshots = await db
    .select()
    .from(analyticsSnapshot)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(analyticsSnapshot.date))

  // Calculate totals from orders
  const orders = await db
    .select()
    .from(order)
    .orderBy(desc(order.createdAt))

  const totalRevenue = orders.reduce(
    (sum, o) => sum + Number(o.total),
    0
  )

  return {
    snapshots,
    summary: {
      totalRevenue,
      totalOrders: orders.length,
      averageOrderValue: orders.length > 0 ? totalRevenue / orders.length : 0,
    },
  }
}

export async function getSalesReport(days: number = 30) {
  await checkAdminRole()

  const startDate = new Date()
  startDate.setDate(startDate.getDate() - days)

  const salesByDate = await db
    .select()
    .from(order)
    .where(gte(order.createdAt, startDate))
    .orderBy(order.createdAt)

  // Group by date
  const grouped = salesByDate.reduce(
    (acc: Record<string, any>, o) => {
      const date = new Date(o.createdAt).toLocaleDateString()
      if (!acc[date]) {
        acc[date] = { date, revenue: 0, orders: 0 }
      }
      acc[date].revenue += Number(o.total)
      acc[date].orders += 1
      return acc
    },
    {}
  )

  return Object.values(grouped)
}

export async function getTopProducts(limit: number = 10) {
  await checkAdminRole()

  const topProducts = await db
    .select({
      productId: orderItem.productId,
      productName: orderItem.productName,
      quantity: orderItem.quantity,
    })
    .from(orderItem)
    .orderBy(desc(orderItem.quantity))
    .limit(limit)

  // Group by product
  const grouped = topProducts.reduce(
    (acc: Record<string, any>, item) => {
      if (!acc[item.productId]) {
        acc[item.productId] = {
          productName: item.productName,
          totalQuantitySold: 0,
        }
      }
      acc[item.productId].totalQuantitySold += item.quantity
      return acc
    },
    {}
  )

  return Object.values(grouped).sort(
    (a, b) => b.totalQuantitySold - a.totalQuantitySold
  )
}

export async function getInventoryStatus() {
  await checkAdminRole()

  const allInventory = await db
    .select({
      productId: inventory.id,
      productName: product.name,
      quantity: inventory.quantity,
      threshold: inventory.lowStockThreshold,
      price: product.price,
    })
    .from(inventory)
    .innerJoin(product, eq(inventory.productId, product.id))
    .orderBy(product.name)

  return allInventory
}

export async function assignAdminRole(userId: string) {
  await checkAdminRole()

  const existingRole = await db
    .select()
    .from(userRole)
    .where(eq(userRole.userId, userId))
    .then(res => res[0])

  if (existingRole) {
    await db.update(userRole).set({
      role: 'admin',
    }).where(eq(userRole.id, existingRole.id))
  } else {
    const roleId = `role_${crypto.randomBytes(12).toString('hex')}`
    await db.insert(userRole).values({
      id: roleId,
      userId,
      role: 'admin',
    })
  }

  revalidatePath('/admin')
}
