'use client'

import { useEffect, useState } from 'react'
import { getCart, removeFromCart, updateCartItem } from '@/app/actions/cart'
import { createOrder } from '@/app/actions/orders'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { toast } from 'sonner'
import { Trash2 } from 'lucide-react'

export default function CartPage() {
  const [cart, setCart] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    fetchCart()
  }, [])

  const fetchCart = async () => {
    setLoading(true)
    try {
      const data = await getCart()
      setCart(data)
    } catch (error) {
      toast.error('Failed to load cart')
      setTimeout(() => window.location.href = '/sign-in', 500)
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveItem = async (cartItemId: string) => {
    try {
      await removeFromCart(cartItemId)
      setCart((prev: any) => ({
        ...prev,
        items: prev.items.filter((item: any) => item.id !== cartItemId),
      }))
      toast.success('Item removed from cart')
    } catch (error) {
      toast.error('Failed to remove item')
    }
  }

  const handleUpdateQuantity = async (cartItemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      await handleRemoveItem(cartItemId)
      return
    }
    
    try {
      await updateCartItem(cartItemId, newQuantity)
      setCart((prev: any) => ({
        ...prev,
        items: prev.items.map((item: any) =>
          item.id === cartItemId ? { ...item, quantity: newQuantity } : item
        ),
      }))
    } catch (error) {
      toast.error('Failed to update quantity')
    }
  }

  const handleCheckout = async () => {
    setProcessing(true)
    try {
      const result = await createOrder()
      toast.success(`Order created: ${result.orderNumber}`)
      setCart({ items: [], total: 0 })
      setTimeout(() => redirect('/orders'), 1000)
    } catch (error) {
      toast.error('Failed to create order')
    } finally {
      setProcessing(false)
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!cart || cart.items.length === 0) {
    return (
      <main className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <h1 className="text-4xl font-bold mb-8 text-foreground">Shopping Cart</h1>
          <div className="text-center py-12 bg-card border rounded-lg">
            <p className="text-muted-foreground mb-4">Your cart is empty</p>
            <Link href="/catalog">
              <Button>Continue Shopping</Button>
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-8 text-foreground">Shopping Cart</h1>
        
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {cart.items.map((item: any) => (
              <div
                key={item.id}
                className="bg-card border rounded-lg p-6 flex gap-4"
              >
                {item.product.image && (
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-24 h-24 object-cover rounded"
                  />
                )}
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground mb-2">
                    {item.product.name}
                  </h3>
                  <p className="text-primary font-bold">
                    ${Number(item.product.price).toFixed(2)} each
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                      className="px-2 py-1 border rounded hover:bg-muted"
                    >
                      -
                    </button>
                    <span className="w-8 text-center">{item.quantity}</span>
                    <button
                      onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                      className="px-2 py-1 border rounded hover:bg-muted"
                    >
                      +
                    </button>
                  </div>
                  <p className="font-semibold text-foreground">
                    ${(Number(item.product.price) * item.quantity).toFixed(2)}
                  </p>
                  <button
                    onClick={() => handleRemoveItem(item.id)}
                    className="text-destructive hover:text-destructive/80"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-1">
            <div className="bg-card border rounded-lg p-6 sticky top-4">
              <h2 className="text-xl font-bold mb-4 text-foreground">Order Summary</h2>
              <div className="space-y-3 mb-6 pb-6 border-b">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-semibold">${(cart.total / 1.1).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax (10%)</span>
                  <span className="font-semibold">${(cart.total * 0.1 / 1.1).toFixed(2)}</span>
                </div>
              </div>
              <div className="flex justify-between mb-6 text-lg">
                <span className="font-bold text-foreground">Total</span>
                <span className="font-bold text-primary">${cart.total.toFixed(2)}</span>
              </div>
              <Button
                size="lg"
                className="w-full"
                onClick={handleCheckout}
                disabled={processing}
              >
                {processing ? 'Processing...' : 'Proceed to Checkout'}
              </Button>
              <Link href="/catalog">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full mt-2"
                >
                  Continue Shopping
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
