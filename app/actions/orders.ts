'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import {
  order,
  orderItem,
  cart,
  product,
  inventory,
  loyaltyMember,
  notification,
} from '@/lib/db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import crypto from 'crypto'
import Decimal from 'decimal.js'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export async function getOrders() {
  const userId = await getUserId()

  const orders = await db
    .select()
    .from(order)
    .where(eq(order.userId, userId))
    .orderBy(desc(order.createdAt))

  const ordersWithItems = await Promise.all(
    orders.map(async (o) => {
      const items = await db
        .select()
        .from(orderItem)
        .where(eq(orderItem.orderId, o.id))
      return { ...o, items }
    })
  )

  return ordersWithItems
}

export async function getOrderById(id: string) {
  const userId = await getUserId()

  const o = await db
    .select()
    .from(order)
    .where(and(eq(order.id, id), eq(order.userId, userId)))
    .then(res => res[0])

  if (!o) throw new Error('Order not found')

  const items = await db
    .select()
    .from(orderItem)
    .where(eq(orderItem.orderId, id))

  return { ...o, items }
}

export async function createOrder(shippingAddress?: any) {
  const userId = await getUserId()

  // Get cart items
  const cartItems = await db
    .select({
      cartId: cart.id,
      productId: cart.productId,
      quantity: cart.quantity,
      productName: product.name,
      price: product.price,
    })
    .from(cart)
    .innerJoin(product, eq(cart.productId, product.id))
    .where(eq(cart.userId, userId))

  if (cartItems.length === 0) throw new Error('Cart is empty')

  // Calculate totals
  const subtotal = cartItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  )
  
  const tax = subtotal * 0.1 // 10% tax
  const total = subtotal + tax

  // Create order
  const orderId = `ord_${crypto.randomBytes(12).toString('hex')}`
  const orderNumber = `ORD-${Date.now()}`

  await db.insert(order).values({
    id: orderId,
    userId,
    orderNumber,
    status: 'pending',
    subtotal: new Decimal(subtotal.toString()),
    tax: new Decimal(tax.toString()),
    total: new Decimal(total.toString()),
    shippingAddress,
  })

  // Create order items and update inventory
  for (const item of cartItems) {
    const itemId = `orditem_${crypto.randomBytes(12).toString('hex')}`
    await db.insert(orderItem).values({
      id: itemId,
      orderId,
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      price: item.price,
      subtotal: new Decimal((Number(item.price) * item.quantity).toString()),
    })

    // Update inventory
    const inv = await db
      .select()
      .from(inventory)
      .where(eq(inventory.productId, item.productId))
      .then(res => res[0])

    if (inv) {
      await db.update(inventory).set({
        quantity: Math.max(0, inv.quantity - item.quantity),
      }).where(eq(inventory.id, inv.id))
    }
  }

  // Update loyalty points (1 point per dollar)
  const loyaltyRecord = await db
    .select()
    .from(loyaltyMember)
    .where(eq(loyaltyMember.userId, userId))
    .then(res => res[0])

  if (loyaltyRecord) {
    const newPoints = loyaltyRecord.points + Math.floor(total)
    const newTier = getTierFromSpent(loyaltyRecord.totalSpent + total)
    
    await db.update(loyaltyMember).set({
      points: newPoints,
      tier: newTier,
      totalSpent: new Decimal((loyaltyRecord.totalSpent + total).toString()),
    }).where(eq(loyaltyMember.id, loyaltyRecord.id))
  } else {
    const loyaltyId = `loy_${crypto.randomBytes(12).toString('hex')}`
    await db.insert(loyaltyMember).values({
      id: loyaltyId,
      userId,
      points: Math.floor(total),
      tier: getTierFromSpent(total),
      totalSpent: new Decimal(total.toString()),
    })
  }

  // Clear cart
  await db.delete(cart).where(eq(cart.userId, userId))

  // Create notification
  const notifId = `notif_${crypto.randomBytes(12).toString('hex')}`
  await db.insert(notification).values({
    id: notifId,
    userId,
    type: 'order_created',
    title: 'Order Confirmed',
    message: `Your order ${orderNumber} has been created. Total: $${total.toFixed(2)}`,
  })

  revalidatePath('/orders')
  return { orderId, orderNumber, total }
}

export async function updateOrderStatus(id: string, status: string) {
  const userId = await getUserId()

  const o = await db
    .select()
    .from(order)
    .where(eq(order.id, id))
    .then(res => res[0])

  if (!o) throw new Error('Order not found')

  // Check if user is admin/staff
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user?.id !== userId) throw new Error('Unauthorized')

  await db.update(order).set({
    status,
    updatedAt: new Date(),
  }).where(eq(order.id, id))

  // Notify customer
  const notifId = `notif_${crypto.randomBytes(12).toString('hex')}`
  await db.insert(notification).values({
    id: notifId,
    userId: o.userId,
    type: 'order_updated',
    title: 'Order Updated',
    message: `Your order ${o.orderNumber} status is now: ${status}`,
  })

  revalidatePath('/orders')
}

function getTierFromSpent(spent: number): string {
  if (spent >= 1000) return 'gold'
  if (spent >= 500) return 'silver'
  return 'bronze'
}
