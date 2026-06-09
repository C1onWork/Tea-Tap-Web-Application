import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import {
  getSalesMetrics,
  getTopProducts,
  getPOSMetrics,
  getCustomerMetrics,
} from '@/app/actions/analytics'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { BarChart3, TrendingUp, DollarSign, ShoppingCart } from 'lucide-react'

export const metadata = {
  title: 'Analytics - TeaTAP',
  description: 'Sales and business analytics reports',
}

export default async function AnalyticsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')

  const [salesMetrics, topProducts, posMetrics, customerMetrics] = await Promise.all([
    getSalesMetrics(30),
    getTopProducts(10),
    getPOSMetrics(),
    getCustomerMetrics(),
  ])

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Analytics</h1>
            <p className="text-muted-foreground mt-1">
              Last 30 days performance metrics
            </p>
          </div>
          <Link href="/admin">
            <Button variant="outline">Back to Admin</Button>
          </Link>
        </div>

        {/* Key Metrics */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">Total Revenue</p>
                <p className="text-3xl font-bold text-primary mt-2">
                  ${Number(salesMetrics.totalRevenue).toFixed(2)}
                </p>
              </div>
              <DollarSign className="text-primary" size={32} />
            </div>
          </div>

          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">Total Orders</p>
                <p className="text-3xl font-bold text-primary mt-2">
                  {salesMetrics.totalOrders}
                </p>
              </div>
              <ShoppingCart className="text-primary" size={32} />
            </div>
          </div>

          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">Average Order</p>
                <p className="text-3xl font-bold text-primary mt-2">
                  ${Number(salesMetrics.avgOrderValue).toFixed(2)}
                </p>
              </div>
              <BarChart3 className="text-primary" size={32} />
            </div>
          </div>

          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">Tax Collected</p>
                <p className="text-3xl font-bold text-primary mt-2">
                  ${Number(salesMetrics.totalTax).toFixed(2)}
                </p>
              </div>
              <TrendingUp className="text-primary" size={32} />
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Top Products */}
          <div className="lg:col-span-2 bg-card border rounded-lg p-6">
            <h2 className="text-2xl font-bold text-foreground mb-6">Top Products</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-semibold text-muted-foreground">
                      Product
                    </th>
                    <th className="text-right py-3 px-4 font-semibold text-muted-foreground">
                      Units Sold
                    </th>
                    <th className="text-right py-3 px-4 font-semibold text-muted-foreground">
                      Revenue
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((product, index) => (
                    <tr key={product.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium text-foreground">
                            {index + 1}. {product.name}
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right text-foreground">
                        {product.quantitySold}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-primary">
                        ${Number(product.revenue).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* POS Metrics */}
          <div className="bg-card border rounded-lg p-6">
            <h2 className="text-2xl font-bold text-foreground mb-6">POS Summary</h2>
            <div className="space-y-4">
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-muted-foreground text-sm">Active Sessions</p>
                <p className="text-2xl font-bold text-foreground mt-1">
                  {posMetrics.activeSessions}
                </p>
              </div>
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-muted-foreground text-sm">Active Cash</p>
                <p className="text-2xl font-bold text-foreground mt-1">
                  ${Number(posMetrics.activeCashTotal).toFixed(2)}
                </p>
              </div>
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-muted-foreground text-sm">Closed Sessions Revenue</p>
                <p className="text-2xl font-bold text-foreground mt-1">
                  ${Number(posMetrics.closedSessionsRevenue).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Daily Revenue Chart */}
        <div className="bg-card border rounded-lg p-6 mt-8">
          <h2 className="text-2xl font-bold text-foreground mb-6">Daily Revenue</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-semibold text-muted-foreground">
                    Date
                  </th>
                  <th className="text-right py-3 px-4 font-semibold text-muted-foreground">
                    Orders
                  </th>
                  <th className="text-right py-3 px-4 font-semibold text-muted-foreground">
                    Revenue
                  </th>
                </tr>
              </thead>
              <tbody>
                {salesMetrics.dailyData.map((day: any) => (
                  <tr key={day.date} className="border-b hover:bg-muted/50">
                    <td className="py-3 px-4 text-foreground">{day.date}</td>
                    <td className="py-3 px-4 text-right text-foreground">{day.orders}</td>
                    <td className="py-3 px-4 text-right font-semibold text-primary">
                      ${Number(day.revenue).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Customers */}
        <div className="bg-card border rounded-lg p-6 mt-8">
          <h2 className="text-2xl font-bold text-foreground mb-6">Top Customers</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-semibold text-muted-foreground">
                    Customer ID
                  </th>
                  <th className="text-right py-3 px-4 font-semibold text-muted-foreground">
                    Orders
                  </th>
                  <th className="text-right py-3 px-4 font-semibold text-muted-foreground">
                    Total Spent
                  </th>
                </tr>
              </thead>
              <tbody>
                {customerMetrics.map((customer, index) => (
                  <tr key={customer.userId} className="border-b hover:bg-muted/50">
                    <td className="py-3 px-4">
                      <p className="font-medium text-foreground">
                        #{index + 1}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {customer.userId.substring(0, 8)}...
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right text-foreground">
                      {customer.orderCount}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-primary">
                      ${Number(customer.totalSpent).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  )
}
