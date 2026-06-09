import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getOrders } from '@/app/actions/orders'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export const metadata = {
  title: 'My Orders - TeaTAP',
  description: 'View your order history',
}

export default async function OrdersPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')

  const orders = await getOrders()

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'shipped':
        return 'bg-blue-100 text-blue-800'
      case 'processing':
        return 'bg-yellow-100 text-yellow-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-2 text-foreground">My Orders</h1>
        <p className="text-muted-foreground mb-8">
          View and track your orders
        </p>

        {orders.length === 0 ? (
          <div className="text-center py-12 bg-card border rounded-lg">
            <p className="text-muted-foreground mb-4">No orders yet</p>
            <Link href="/catalog">
              <Button>Start Shopping</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-card border rounded-lg p-6"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">
                      {order.orderNumber}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary">
                      ${Number(order.total).toFixed(2)}
                    </p>
                    <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium mt-2 ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-semibold text-foreground mb-2">Items</h4>
                  <ul className="space-y-2">
                    {order.items.map((item: any) => (
                      <li
                        key={item.id}
                        className="flex justify-between text-sm text-muted-foreground"
                      >
                        <span>
                          {item.productName} x {item.quantity}
                        </span>
                        <span>
                          ${Number(item.subtotal).toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t mt-4 pt-4 flex justify-between items-center">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Subtotal: ${Number(order.subtotal).toFixed(2)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Tax: ${Number(order.tax).toFixed(2)}
                    </p>
                  </div>
                  <Link href={`/orders/${order.id}`}>
                    <Button variant="outline">View Details</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
