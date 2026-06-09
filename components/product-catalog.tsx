'use client'

import { useEffect, useState } from 'react'
import { getProducts } from '@/app/actions/products'
import { addToCart } from '@/app/actions/cart'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { toast } from 'sonner'

export default function ProductCatalog() {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')

  useEffect(() => {
    fetchProducts()
  }, [filter])

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const data = await getProducts({ search: filter || undefined })
      setProducts(data)
    } catch (error) {
      toast.error('Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  const handleAddToCart = async (productId: string, productName: string) => {
    try {
      await addToCart(productId, 1)
      toast.success(`${productName} added to cart`)
    } catch (error) {
      toast.error('Failed to add to cart')
    }
  }

  if (loading) {
    return <div className="text-center py-12">Loading products...</div>
  }

  return (
    <div className="space-y-8">
      <div className="flex gap-4">
        <input
          type="text"
          placeholder="Search products..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="flex-1 px-4 py-2 border rounded-lg bg-background"
        />
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          No products found
        </div>
      ) : (
        <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <div
              key={product.id}
              className="bg-card border rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
            >
              {product.image && (
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-48 object-cover"
                />
              )}
              <div className="p-4">
                <h3 className="font-semibold text-foreground mb-2 line-clamp-2">
                  {product.name}
                </h3>
                <p className="text-sm text-muted-foreground mb-2">
                  {product.category}
                </p>
                {product.avgRating > 0 && (
                  <div className="text-sm text-yellow-500 mb-2">
                    {'⭐'.repeat(Math.round(product.avgRating))} ({product.reviewCount})
                  </div>
                )}
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-2xl font-bold text-foreground">
                    ${product.price}
                  </span>
                </div>
                {product.inventory?.quantity > 0 ? (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      {product.inventory.quantity} in stock
                    </p>
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => handleAddToCart(product.id, product.name)}
                    >
                      Add to Cart
                    </Button>
                  </div>
                ) : (
                  <Button size="sm" variant="secondary" disabled className="w-full">
                    Out of Stock
                  </Button>
                )}
                <Link href={`/product/${product.id}`}>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full mt-2"
                  >
                    View Details
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
