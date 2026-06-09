'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import {
  posSession,
  product,
  inventory,
  order,
  orderItem,
  userRole,
  inventoryLog,
} from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import crypto from 'crypto'
import Decimal from 'decimal.js'

async function getCashierUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  
  const role = await db
    .select()
    .from(userRole)
    .where(
      and(
        eq(userRole.userId, session.user.id),
        eq(userRole.role, 'cashier')
      )
    )
    .then(res => res[0])

  if (!role) throw new Error('Cashier access required')
  return session.user.id
}

export async function openPOSSession(startingCash: number) {
  const cashierId = await getCashierUserId()

  const sessionId = `pos_${crypto.randomBytes(12).toString('hex')}`
  
  await db.insert(posSession).values({
    id: sessionId,
    cashierId,
    startingCash: new Decimal(startingCash.toString()),
    totalSales: new Decimal('0'),
  })

  revalidatePath('/pos')
  return { sessionId }
}

export async function getActivePOSSession() {
  const cashierId = await getCashierUserId()

  const session = await db
    .select()
    .from(posSession)
    .where(
      and(
        eq(posSession.cashierId, cashierId),
        eq(posSession.closedAt, null)
      )
    )
    .then(res => res[0])

  if (!session) return null
  
  return session
}

export async function closePOSSession(sessionId: string, endingCash: number) {
  const cashierId = await getCashierUserId()

  const session = await db
    .select()
    .from(posSession)
    .where(eq(posSession.id, sessionId))
    .then(res => res[0])

  if (!session || session.cashierId !== cashierId) {
    throw new Error('Invalid session')
  }

  await db.update(posSession).set({
    closedAt: new Date(),
    endingCash: new Decimal(endingCash.toString()),
  }).where(eq(posSession.id, sessionId))

  revalidatePath('/pos')
  return { sessionId }
}

export async function createPOSOrder(items: Array<{ productId: string; quantity: number }>) {
  const cashierId = await getCashierUserId()

  // Get active session
  const session = await getActivePOSSession()
  if (!session) throw new Error('No active POS session')

  // Validate and get products
  let subtotal = new Decimal('0')
  const orderItems = []

  for (const item of items) {
    const p = await db
      .select()
      .from(product)
      .where(eq(product.id, item.productId))
      .then(res => res[0])

    if (!p) throw new Error(`Product ${item.productId} not found`)

    const itemSubtotal = new Decimal(p.price.toString()).times(item.quantity)
    subtotal = subtotal.plus(itemSubtotal)

    orderItems.push({
      productId: item.productId,
      productName: p.name,
      quantity: item.quantity,
      price: new Decimal(p.price.toString()),
      subtotal: itemSubtotal,
    })
  }

  const tax = subtotal.times('0.1')
  const total = subtotal.plus(tax)

  // Create order
  const orderId = `ord_${crypto.randomBytes(12).toString('hex')}`
  const orderNumber = `POS-${Date.now()}`

  await db.insert(order).values({
    id: orderId,
    userId: cashierId,
    orderNumber,
    status: 'completed',
    subtotal,
    tax,
    total,
    paymentMethod: 'cash',
  })

  // Add order items and update inventory
  for (const item of orderItems) {
    const itemId = `orditem_${crypto.randomBytes(12).toString('hex')}`
    await db.insert(orderItem).values({
      id: itemId,
      orderId,
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      price: item.price,
      subtotal: item.subtotal,
    })

    // Update inventory
    const inv = await db
      .select()
      .from(inventory)
      .where(eq(inventory.productId, item.productId))
      .then(res => res[0])

    if (inv) {
      const newQuantity = Math.max(0, inv.quantity - item.quantity)
      await db.update(inventory).set({
        quantity: newQuantity,
      }).where(eq(inventory.id, inv.id))

      // Log inventory change
      const logId = `invlog_${crypto.randomBytes(12).toString('hex')}`
      await db.insert(inventoryLog).values({
        id: logId,
        productId: item.productId,
        userId: cashierId,
        type: 'pos_sale',
        quantityChange: -item.quantity,
        reason: `POS Sale: ${orderNumber}`,
      })
    }
  }

  // Update POS session total
  await db.update(posSession).set({
    totalSales: session.totalSales.plus(total),
  }).where(eq(posSession.id, session.id))

  revalidatePath('/pos')
  return {
    orderId,
    orderNumber,
    subtotal: subtotal.toString(),
    tax: tax.toString(),
    total: total.toString(),
  }
}

export async function getPOSProducts() {
  await getCashierUserId()

  const products = await db
    .select({
      id: product.id,
      name: product.name,
      price: product.price,
      category: product.category,
    })
    .from(product)
    .where(eq(product.active, true))

  // Get inventory
  const productsWithInventory = await Promise.all(
    products.map(async (p) => {
      const inv = await db
        .select()
        .from(inventory)
        .where(eq(inventory.productId, p.id))
        .then(res => res[0] || { quantity: 0 })

      return { ...p, inStock: inv.quantity > 0, quantity: inv.quantity }
    })
  )

  return productsWithInventory
}
