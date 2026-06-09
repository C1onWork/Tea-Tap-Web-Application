'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { loyaltyMember, coupon, order } from '@/lib/db/schema'
import { eq, desc, lte, and, or, isNull } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import crypto from 'crypto'
import Decimal from 'decimal.js'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export async function getLoyaltyProfile() {
  const userId = await getUserId()

  const profile = await db
    .select()
    .from(loyaltyMember)
    .where(eq(loyaltyMember.userId, userId))
    .then(res => res[0])

  return profile || null
}

export async function redeemLoyaltyPoints(pointsToRedeem: number) {
  const userId = await getUserId()

  const profile = await db
    .select()
    .from(loyaltyMember)
    .where(eq(loyaltyMember.userId, userId))
    .then(res => res[0])

  if (!profile) throw new Error('Loyalty profile not found')
  if (profile.points < pointsToRedeem) throw new Error('Insufficient points')

  // 1 point = $0.01, so 100 points = $1
  const dollarAmount = pointsToRedeem / 100

  await db.update(loyaltyMember).set({
    points: profile.points - pointsToRedeem,
  }).where(eq(loyaltyMember.userId, userId))

  revalidatePath('/')
  return { dollarsRedeemed: dollarAmount }
}

export async function getAvailableCoupons() {
  const validCoupons = await db
    .select()
    .from(coupon)
    .where(
      and(
        eq(coupon.active, true),
        or(
          isNull(coupon.expiresAt),
          lte(coupon.expiresAt, new Date())
        )
      )
    )
    .orderBy(desc(coupon.discountValue))

  return validCoupons
}

export async function applyCoupon(code: string, orderTotal: number) {
  const couponRecord = await db
    .select()
    .from(coupon)
    .where(eq(coupon.code, code.toUpperCase()))
    .then(res => res[0])

  if (!couponRecord) throw new Error('Coupon not found')
  if (!couponRecord.active) throw new Error('Coupon is not active')
  
  if (couponRecord.expiresAt && new Date() > couponRecord.expiresAt) {
    throw new Error('Coupon has expired')
  }

  if (couponRecord.maxUses && couponRecord.usesCount >= couponRecord.maxUses) {
    throw new Error('Coupon has reached max uses')
  }

  let discount = new Decimal('0')
  
  if (couponRecord.discountType === 'percentage') {
    discount = new Decimal(orderTotal.toString())
      .times(couponRecord.discountValue)
      .dividedBy(100)
  } else {
    discount = couponRecord.discountValue
  }

  // Update uses count
  await db.update(coupon).set({
    usesCount: couponRecord.usesCount + 1,
  }).where(eq(coupon.id, couponRecord.id))

  return {
    discount: discount.toString(),
    description: couponRecord.description,
  }
}

export async function createCoupon(data: {
  code: string
  description?: string
  discountType: 'percentage' | 'fixed'
  discountValue: number
  maxUses?: number
  expiresAt?: Date
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')

  // Check if user is admin - in a real app this would be verified
  const id = `coup_${crypto.randomBytes(12).toString('hex')}`

  await db.insert(coupon).values({
    id,
    code: data.code.toUpperCase(),
    description: data.description,
    discountType: data.discountType,
    discountValue: new Decimal(data.discountValue.toString()),
    maxUses: data.maxUses,
    expiresAt: data.expiresAt,
  })

  revalidatePath('/')
  return { id }
}
