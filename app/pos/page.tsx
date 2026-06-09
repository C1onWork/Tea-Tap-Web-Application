'use client'

import { useEffect, useState } from 'react'
import { getActivePOSSession, openPOSSession, closePOSSession, createPOSOrder, getPOSProducts } from '@/app/actions/pos'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { toast } from 'sonner'
import { Trash2, Plus, Minus, X } from 'lucide-react'

export default function POSPage() {
  const [session, setSession] = useState<any>(null)
  const [products, setProducts] = useState<any[]>([])
  const [cart, setCart] = useState<Array<{ productId: string; productName: string; quantity: number; price: number }>>([])
  const [loading, setLoading] = useState(true)
  const [sessionSetup, setSessionSetup] = useState(false)
  const [startingCash, setStartingCash] = useState('')
  const [endingCash, setEndingCash] = useState('')

  useEffect(() => {
    initializePOS()
  }, [])

  const initializePOS = async () => {
    setLoading(true)
    try {
      const activeSession = await getActivePOSSession()
      if (activeSession) {
        setSession(activeSession)
      } else {
        setSessionSetup(true)
      }
      
      const prods = await getPOSProducts()
      setProducts(prods)
    } catch (error) {
      toast.error('Failed to initialize POS')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenSession = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const startCash = parseFloat(startingCash)
      if (isNaN(startCash) || startCash < 0) {
        toast.error('Invalid starting cash amount')
        return
      }

      const result = await openPOSSession(startCash)
      const activeSession = await getActivePOSSession()
      setSession(activeSession)
      setSessionSetup(false)
      setStartingCash('')
      toast.success('POS session opened')
    } catch (error) {
      toast.error('Failed to open session')
    }
  }

  const handleCloseSession = async () => {
    if (!session) return
    
    const endCash = parseFloat(endingCash)
    if (isNaN(endCash)) {
      toast.error('Invalid ending cash amount')
      return
    }

    try {
      await closePOSSession(session.id, endCash)
      setSession(null)
      setCart([])
      setEndingCash('')
      setSessionSetup(true)
      toast.success('POS session closed')
    } catch (error) {
      toast.error('Failed to close session')
    }
  }

  const handleAddToCart = (product: any) => {
    if (!product.inStock) {
      toast.error('Out of stock')
      return
    }

    const existingItem = cart.find(item => item.productId === product.id)
    if (existingItem) {
      setCart(
        cart.map(item =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      )
    } else {
      setCart([
        ...cart,
        {
          productId: product.id,
          productName: product.name,
          quantity: 1,
          price: parseFloat(product.price),
        },
      ])
    }
  }

  const handleRemoveFromCart = (productId: string) => {
    setCart(cart.filter(item => item.productId !== productId))
  }

  const handleUpdateQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      handleRemoveFromCart(productId)
    } else {
      setCart(
        cart.map(item =>
          item.productId === productId
            ? { ...item, quantity: newQuantity }
            : item
        )
      )
    }
  }

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty')
      return
    }

    try {
      await createPOSOrder(
        cart.map(item => ({ productId: item.productId, quantity: item.quantity }))
      )
      setCart([])
      toast.success('Order completed')
      await initializePOS()
    } catch (error) {
      toast.error('Failed to complete order')
    }
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const tax = cartTotal * 0.1
  const grandTotal = cartTotal + tax

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (sessionSetup) {
    return (
      <main className="min-h-screen bg-background p-4">
        <div className="max-w-md mx-auto pt-20">
          <div className="bg-card border rounded-lg p-8">
            <h1 className="text-3xl font-bold mb-2 text-foreground">POS System</h1>
            <p className="text-muted-foreground mb-8">Start a new session</p>

            <form onSubmit={handleOpenSession} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Starting Cash
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={startingCash}
                  onChange={(e) => setStartingCash(e.target.value)}
                  placeholder="100.00"
                  className="w-full px-4 py-2 border rounded-lg bg-background text-foreground"
                  required
                />
              </div>
              <Button type="submit" className="w-full">
                Open Session
              </Button>
            </form>

            <Link href="/admin">
              <Button variant="outline" className="w-full mt-4">
                Back to Admin
              </Button>
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="flex h-screen">
        {/* Products Section */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="bg-card border-b p-4 flex justify-between items-center">
            <h1 className="text-2xl font-bold text-foreground">POS Terminal</h1>
            <div className="flex gap-2">
              <Link href="/admin">
                <Button variant="outline" size="sm">
                  Admin
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((product) => (
                <button
                  key={product.id}
                  onClick={() => handleAddToCart(product)}
                  disabled={!product.inStock}
                  className={`p-4 rounded-lg border text-left transition-all ${
                    product.inStock
                      ? 'bg-card hover:shadow-lg cursor-pointer'
                      : 'bg-muted opacity-50 cursor-not-allowed'
                  }`}
                >
                  <h3 className="font-semibold text-foreground text-sm line-clamp-2">
                    {product.name}
                  </h3>
                  <p className="text-lg font-bold text-primary mt-2">
                    ${parseFloat(product.price).toFixed(2)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {product.quantity} in stock
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Cart Section */}
        <div className="w-80 bg-card border-l flex flex-col">
          {/* Cart Items */}
          <div className="flex-1 overflow-auto p-4 space-y-3">
            {cart.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                No items in cart
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.productId} className="bg-background border rounded-lg p-3">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-semibold text-foreground text-sm">
                        {item.productName}
                      </h3>
                      <p className="text-primary font-bold">
                        ${item.price.toFixed(2)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRemoveFromCart(item.productId)}
                      className="text-destructive hover:text-destructive/80"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleUpdateQuantity(item.productId, item.quantity - 1)}
                      className="px-2 py-1 border rounded hover:bg-muted"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="flex-1 text-center font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => handleUpdateQuantity(item.productId, item.quantity + 1)}
                      className="px-2 py-1 border rounded hover:bg-muted"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <div className="text-right mt-2">
                    <p className="text-foreground font-bold">
                      ${(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Totals and Checkout */}
          <div className="border-t p-4 space-y-3">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-semibold">${cartTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tax (10%)</span>
                <span className="font-semibold">${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-lg">
                <span className="font-bold text-foreground">Total</span>
                <span className="font-bold text-primary">${grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <Button
              onClick={handleCheckout}
              disabled={cart.length === 0}
              className="w-full"
              size="lg"
            >
              Complete Sale
            </Button>

            <div className="border-t pt-3">
              <label className="text-xs text-muted-foreground block mb-1">
                Ending Cash
              </label>
              <input
                type="number"
                step="0.01"
                value={endingCash}
                onChange={(e) => setEndingCash(e.target.value)}
                placeholder="0.00"
                className="w-full px-2 py-1 border rounded text-sm bg-background text-foreground mb-2"
              />
              <Button
                onClick={handleCloseSession}
                variant="outline"
                size="sm"
                className="w-full"
              >
                Close Session
              </Button>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
