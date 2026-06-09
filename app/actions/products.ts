'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import {
  product,
  inventory,
  review,
  loyaltyMember,
  userRole,
} from '@/lib/db/schema'
import { eq, desc, and, ilike, gte, lte } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import crypto from 'crypto'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

async function getAdminOrOwner() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  
  const roles = await db
    .select({ role: userRole.role })
    .from(userRole)
    .where(eq(userRole.userId, session.user.id))
  
  const isAdmin = roles.some(r => ['admin', 'inventory'].includes(r.role))
  return { userId: session.user.id, isAdmin }
}

export async function getProducts(filters?: {
  category?: string
  minPrice?: number
  maxPrice?: number
  search?: string
}) {
  const conditions = [eq(product.active, true)]
  
  if (filters?.category) {
    conditions.push(eq(product.category, filters.category))
  }
  
  if (filters?.minPrice !== undefined) {
    conditions.push(gte(product.price, filters.minPrice.toString()))
  }
  
  if (filters?.maxPrice !== undefined) {
    conditions.push(lte(product.price, filters.maxPrice.toString()))
  }
  
  if (filters?.search) {
    conditions.push(ilike(product.name, `%${filters.search}%`))
  }

  const products = await db
    .select()
    .from(product)
    .where(and(...conditions))
    .orderBy(desc(product.createdAt))

  // Get inventory for each product
  const productsWithInventory = await Promise.all(
    products.map(async (p) => {
      const inv = await db
        .select()
        .from(inventory)
        .where(eq(inventory.productId, p.id))
        .then(res => res[0] || { quantity: 0, lowStockThreshold: 10 })
      
      const reviews = await db
        .select()
        .from(review)
        .where(eq(review.productId, p.id))
      
      const avgRating = reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0

      return { ...p, inventory: inv, reviewCount: reviews.length, avgRating }
    })
  )

  return productsWithInventory
}

export async function getProductById(id: string) {
  const p = await db
    .select()
    .from(product)
    .where(eq(product.id, id))
    .then(res => res[0])

  if (!p) return null

  const inv = await db
    .select()
    .from(inventory)
    .where(eq(inventory.productId, id))
    .then(res => res[0])

  const reviews = await db
    .select()
    .from(review)
    .where(eq(review.productId, id))
    .orderBy(desc(review.createdAt))

  return {
    ...p,
    inventory: inv || { quantity: 0, lowStockThreshold: 10 },
    reviews,
    avgRating: reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0,
  }
}

export async function createProduct(data: {
  name: string
  description?: string
  category: string
  price: number
  cost?: number
  sku?: string
  image?: string
}) {
  const { userId, isAdmin } = await getAdminOrOwner()
  if (!isAdmin) throw new Error('Only admin can create products')

  const id = `prod_${crypto.randomBytes(12).toString('hex')}`
  
  await db.insert(product).values({
    id,
    userId,
    name: data.name,
    description: data.description,
    category: data.category,
    price: data.price.toString(),
    cost: data.cost?.toString(),
    sku: data.sku,
    image: data.image,
  })

  const invId = `inv_${crypto.randomBytes(12).toString('hex')}`
  await db.insert(inventory).values({
    id: invId,
    productId: id,
    quantity: 0,
    lowStockThreshold: 10,
  })

  revalidatePath('/')
  return { id }
}

export async function updateProduct(id: string, data: Partial<typeof product.$inferInsert>) {
  const { userId, isAdmin } = await getAdminOrOwner()
  if (!isAdmin) throw new Error('Only admin can update products')

  await db.update(product).set({
    ...data,
    updatedAt: new Date(),
  }).where(eq(product.id, id))

  revalidatePath('/')
  return { id }
}

export async function deleteProduct(id: string) {
  const { userId, isAdmin } = await getAdminOrOwner()
  if (!isAdmin) throw new Error('Only admin can delete products')

  await db.delete(product).where(eq(product.id, id))
  await db.delete(inventory).where(eq(inventory.productId, id))

  revalidatePath('/')
}

export async function createReview(productId: string, rating: number, comment?: string) {
  const userId = await getUserId()

  const id = `rev_${crypto.randomBytes(12).toString('hex')}`
  
  await db.insert(review).values({
    id,
    userId,
    productId,
    rating,
    comment,
  })

  revalidatePath(`/product/${productId}`)
}

export async function getProductCategories() {
  const categories = await db
    .selectDistinct({ category: product.category })
    .from(product)
    .where(eq(product.active, true))
    .orderBy(product.category)

  return categories.map(c => c.category)
}
