import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { userRole, product, order, inventory } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { BarChart3, Package, ShoppingCart, TrendingUp, Zap, LineChart } from 'lucide-react'

export const metadata = {
  title: 'Admin Dashboard - TeaTAP',
  description: 'Manage your tea shop',
}

export default async function AdminDashboard() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')

  // Check if user is admin
  const adminRole = await db
    .select()
    .from(userRole)
    .where(and(eq(userRole.userId, session.user.id), eq(userRole.role, 'admin')))
    .then(res => res[0])

  if (!adminRole) redirect('/')

  // Get dashboard stats
  const [products, orders, inventoryItems] = await Promise.all([
    db.select().from(product).where(eq(product.userId, session.user.id)),
    db.select().from(order),
    db.select().from(inventory),
  ])

  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total), 0)
  const totalOrders = orders.length
  const totalProducts = products.length
  const lowStockItems = inventoryItems.filter(i => i.quantity <= i.lowStockThreshold).length

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-2 text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage your products, inventory, and view analytics</p>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-12">
          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-muted-foreground text-sm font-medium">Total Revenue</h3>
              <TrendingUp className="text-primary" size={24} />
            </div>
            <p className="text-3xl font-bold text-foreground">
              ${totalRevenue.toFixed(2)}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              {totalOrders} orders
            </p>
          </div>

          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-muted-foreground text-sm font-medium">Total Orders</h3>
              <ShoppingCart className="text-primary" size={24} />
            </div>
            <p className="text-3xl font-bold text-foreground">
              {totalOrders}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Avg: ${totalOrders > 0 ? (totalRevenue / totalOrders).toFixed(2) : 0}
            </p>
          </div>

          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-muted-foreground text-sm font-medium">Products</h3>
              <Package className="text-primary" size={24} />
            </div>
            <p className="text-3xl font-bold text-foreground">
              {totalProducts}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Active products
            </p>
          </div>

          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-muted-foreground text-sm font-medium">Low Stock</h3>
              <BarChart3 className="text-destructive" size={24} />
            </div>
            <p className="text-3xl font-bold text-foreground">
              {lowStockItems}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Items need restocking
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6 text-foreground">Quick Actions</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <Link href="/admin/products">
              <div className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow cursor-pointer">
                <Package className="text-primary mb-4" size={32} />
                <h3 className="font-semibold text-foreground mb-2">Manage Products</h3>
                <p className="text-sm text-muted-foreground">Add, edit, or delete products from your catalog</p>
              </div>
            </Link>

            <Link href="/admin/inventory">
              <div className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow cursor-pointer">
                <BarChart3 className="text-primary mb-4" size={32} />
                <h3 className="font-semibold text-foreground mb-2">Manage Inventory</h3>
                <p className="text-sm text-muted-foreground">Update stock levels and set low stock alerts</p>
              </div>
            </Link>

            <Link href="/admin/orders">
              <div className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow cursor-pointer">
                <ShoppingCart className="text-primary mb-4" size={32} />
                <h3 className="font-semibold text-foreground mb-2">View Orders</h3>
                <p className="text-sm text-muted-foreground">Track and manage customer orders</p>
              </div>
            </Link>

            <Link href="/pos">
              <div className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow cursor-pointer">
                <Zap className="text-primary mb-4" size={32} />
                <h3 className="font-semibold text-foreground mb-2">POS System</h3>
                <p className="text-sm text-muted-foreground">Process in-store transactions and sales</p>
              </div>
            </Link>

            <Link href="/analytics">
              <div className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow cursor-pointer">
                <LineChart className="text-primary mb-4" size={32} />
                <h3 className="font-semibold text-foreground mb-2">Analytics Reports</h3>
                <p className="text-sm text-muted-foreground">View sales data and business analytics</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Low Stock Alert */}
        {lowStockItems > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-12">
            <h3 className="font-semibold text-yellow-900 mb-2">
              ⚠️ {lowStockItems} Item{lowStockItems !== 1 ? 's' : ''} Low on Stock
            </h3>
            <p className="text-sm text-yellow-800 mb-4">
              Please restock items that are below their threshold
            </p>
            <Link href="/admin/inventory">
              <Button size="sm" variant="outline">
                View Inventory
              </Button>
            </Link>
          </div>
        )}

        {/* Recent Orders */}
        <div>
          <h2 className="text-2xl font-bold mb-6 text-foreground">Recent Orders</h2>
          {orders.length === 0 ? (
            <div className="bg-card border rounded-lg p-12 text-center">
              <p className="text-muted-foreground">No orders yet</p>
            </div>
          ) : (
            <div className="bg-card border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted border-b">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                        Order ID
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                        Total
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 10).map((o) => (
                      <tr key={o.id} className="border-b hover:bg-muted/50">
                        <td className="px-6 py-4 text-sm font-mono text-primary">
                          {o.orderNumber}
                        </td>
                        <td className="px-6 py-4 text-sm text-foreground">
                          {new Date(o.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-foreground">
                          ${Number(o.total).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
