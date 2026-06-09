'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { cart, product, inventory } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import crypto from 'crypto'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export async function getCart() {
  const userId = await getUserId()

  const cartItems = await db
    .select({
      id: cart.id,
      productId: cart.productId,
      quantity: cart.quantity,
      addedAt: cart.addedAt,
      product: {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
      },
    })
    .from(cart)
    .innerJoin(product, eq(cart.productId, product.id))
    .where(eq(cart.userId, userId))

  const total = cartItems.reduce(
    (sum, item) => sum + Number(item.product.price) * item.quantity,
    0
  )

  return { items: cartItems, total }
}

export async function addToCart(productId: string, quantity: number = 1) {
  const userId = await getUserId()

  // Check if product exists
  const p = await db
    .select()
    .from(product)
    .where(eq(product.id, productId))
    .then(res => res[0])

  if (!p) throw new Error('Product not found')

  // Check if already in cart
  const existing = await db
    .select()
    .from(cart)
    .where(and(eq(cart.userId, userId), eq(cart.productId, productId)))
    .then(res => res[0])

  if (existing) {
    await db.update(cart).set({
      quantity: existing.quantity + quantity,
    }).where(eq(cart.id, existing.id))
  } else {
    const id = `cart_${crypto.randomBytes(12).toString('hex')}`
    await db.insert(cart).values({
      id,
      userId,
      productId,
      quantity,
    })
  }

  revalidatePath('/cart')
}

export async function updateCartItem(cartItemId: string, quantity: number) {
  const userId = await getUserId()

  const item = await db
    .select()
    .from(cart)
    .where(eq(cart.id, cartItemId))
    .then(res => res[0])

  if (!item || item.userId !== userId) throw new Error('Unauthorized')

  if (quantity <= 0) {
    await db.delete(cart).where(eq(cart.id, cartItemId))
  } else {
    await db.update(cart).set({ quantity }).where(eq(cart.id, cartItemId))
  }

  revalidatePath('/cart')
}

export async function removeFromCart(cartItemId: string) {
  const userId = await getUserId()

  const item = await db
    .select()
    .from(cart)
    .where(eq(cart.id, cartItemId))
    .then(res => res[0])

  if (!item || item.userId !== userId) throw new Error('Unauthorized')

  await db.delete(cart).where(eq(cart.id, cartItemId))
  revalidatePath('/cart')
}

export async function clearCart() {
  const userId = await getUserId()
  await db.delete(cart).where(eq(cart.userId, userId))
  revalidatePath('/cart')
}
