'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { order, orderItem, product, posSession } from '@/lib/db/schema'
import { eq, gte, lte, and, sum, count, desc, sql } from 'drizzle-orm'
import { headers } from 'next/headers'
import Decimal from 'decimal.js'

async function getAdminUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export async function getSalesMetrics(daysBack: number = 30) {
  await getAdminUser()

  const startDate = new Date()
  startDate.setDate(startDate.getDate() - daysBack)

  const orders = await db
    .select({
      total: order.total,
      subtotal: order.subtotal,
      tax: order.tax,
      createdAt: order.createdAt,
      status: order.status,
    })
    .from(order)
    .where(
      and(
        gte(order.createdAt, startDate),
        eq(order.status, 'completed')
      )
    )
    .orderBy(desc(order.createdAt))

  const totalRevenue = orders.reduce((sum, o) => sum.plus(o.total), new Decimal('0'))
  const totalTax = orders.reduce((sum, o) => sum.plus(o.tax), new Decimal('0'))
  const totalOrders = orders.length
  const avgOrderValue = totalOrders > 0 ? totalRevenue.dividedBy(totalOrders) : new Decimal('0')

  // Daily breakdown
  const dailyData: Record<string, any> = {}
  orders.forEach((o) => {
    const date = o.createdAt.toISOString().split('T')[0]
    if (!dailyData[date]) {
      dailyData[date] = {
        date,
        revenue: new Decimal('0'),
        orders: 0,
      }
    }
    dailyData[date].revenue = dailyData[date].revenue.plus(o.total)
    dailyData[date].orders += 1
  })

  return {
    totalRevenue: totalRevenue.toString(),
    totalTax: totalTax.toString(),
    totalOrders,
    avgOrderValue: avgOrderValue.toString(),
    dailyData: Object.values(dailyData).map((d: any) => ({
      date: d.date,
      revenue: d.revenue.toString(),
      orders: d.orders,
    })),
  }
}

export async function getTopProducts(limit: number = 10) {
  await getAdminUser()

  const topProducts = await db
    .select({
      productId: orderItem.productId,
      productName: orderItem.productName,
      quantity: sum(orderItem.quantity),
      revenue: sum(orderItem.subtotal),
      unitsSold: count(orderItem.id),
    })
    .from(orderItem)
    .groupBy(orderItem.productId, orderItem.productName)
    .orderBy(desc(sql`SUM(${orderItem.quantity})`))
    .limit(limit)

  return topProducts.map((p: any) => ({
    id: p.productId,
    name: p.productName,
    quantitySold: p.quantity || 0,
    revenue: p.revenue?.toString() || '0',
    unitsSold: p.unitsSold || 0,
  }))
}

export async function getPOSMetrics() {
  await getAdminUser()

  const sessions = await db
    .select({
      totalSessions: count(posSession.id),
      totalCash: sum(posSession.totalSales),
    })
    .from(posSession)
    .where(eq(posSession.closedAt, null))

  const closedSessions = await db
    .select({
      totalRevenue: sum(posSession.totalSales),
      totalCash: sum(posSession.endingCash),
    })
    .from(posSession)
    .where(lte(posSession.closedAt, new Date()))

  return {
    activeSessions: sessions[0]?.totalSessions || 0,
    activeCashTotal: sessions[0]?.totalCash?.toString() || '0',
    closedSessionsRevenue: closedSessions[0]?.totalRevenue?.toString() || '0',
  }
}

export async function getCustomerMetrics() {
  await getAdminUser()

  const customers = await db
    .select({
      userId: order.userId,
      orders: count(order.id),
      totalSpent: sum(order.total),
    })
    .from(order)
    .groupBy(order.userId)
    .orderBy(desc(sql`SUM(${order.total})`))
    .limit(10)

  return customers.map((c: any) => ({
    userId: c.userId,
    orderCount: c.orders || 0,
    totalSpent: c.totalSpent?.toString() || '0',
  }))
}

export async function getInventoryMetrics() {
  await getAdminUser()

  // This would need inventory data
  // For now, return placeholder
  return {
    lowStockItems: 0,
    outOfStockItems: 0,
    totalValue: '0',
  }
}
