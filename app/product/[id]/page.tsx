'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { getProductById } from '@/app/actions/products'
import { addToCart } from '@/app/actions/cart'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { toast } from 'sonner'
import { Star } from 'lucide-react'

export default function ProductPage() {
  const params = useParams()
  const id = params.id as string
  const [product, setProduct] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    fetchProduct()
  }, [id])

  const fetchProduct = async () => {
    setLoading(true)
    try {
      const data = await getProductById(id)
      if (!data) {
        toast.error('Product not found')
      } else {
        setProduct(data)
      }
    } catch (error) {
      toast.error('Failed to load product')
    } finally {
      setLoading(false)
    }
  }

  const handleAddToCart = async () => {
    setAdding(true)
    try {
      await addToCart(id, quantity)
      toast.success(`${product.name} added to cart`)
      setQuantity(1)
    } catch (error) {
      toast.error('Failed to add to cart')
    } finally {
      setAdding(false)
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!product) {
    return (
      <main className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-12 text-center">
          <h1 className="text-2xl font-bold mb-4">Product not found</h1>
          <Link href="/catalog">
            <Button>Back to Catalog</Button>
          </Link>
        </div>
      </main>
    )
  }

  const inStock = product.inventory.quantity > 0

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Link href="/catalog" className="text-primary hover:underline mb-8 inline-block">
          ← Back to Catalog
        </Link>

        <div className="grid md:grid-cols-2 gap-12">
          {/* Image Section */}
          <div>
            {product.image && (
              <img
                src={product.image}
                alt={product.name}
                className="w-full rounded-lg object-cover"
              />
            )}
          </div>

          {/* Details Section */}
          <div>
            <h1 className="text-4xl font-bold mb-2 text-foreground">
              {product.name}
            </h1>
            <p className="text-muted-foreground text-lg mb-4">
              {product.category}
            </p>

            {/* Rating */}
            {product.avgRating > 0 && (
              <div className="flex items-center gap-2 mb-6">
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={20}
                      className={i < Math.round(product.avgRating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                    />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">
                  ({product.reviewCount} reviews)
                </span>
              </div>
            )}

            {/* Price */}
            <div className="mb-6">
              <span className="text-5xl font-bold text-primary">
                ${Number(product.price).toFixed(2)}
              </span>
              {product.cost && (
                <p className="text-sm text-muted-foreground mt-2">
                  Regular price: ${Number(product.cost).toFixed(2)}
                </p>
              )}
            </div>

            {/* Stock Status */}
            <div className="mb-6">
              {inStock ? (
                <p className="text-green-600 font-semibold">
                  In Stock ({product.inventory.quantity} available)
                </p>
              ) : (
                <p className="text-red-600 font-semibold">Out of Stock</p>
              )}
            </div>

            {/* Description */}
            {product.description && (
              <div className="mb-8">
                <h3 className="font-semibold mb-2 text-foreground">Description</h3>
                <p className="text-muted-foreground">{product.description}</p>
              </div>
            )}

            {/* Add to Cart Section */}
            {inStock && (
              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-4">
                  <label className="font-semibold">Quantity:</label>
                  <div className="flex items-center border rounded-lg">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-4 py-2 hover:bg-muted"
                    >
                      -
                    </button>
                    <span className="px-6 py-2">{quantity}</span>
                    <button
                      onClick={() => setQuantity(quantity + 1)}
                      className="px-4 py-2 hover:bg-muted"
                    >
                      +
                    </button>
                  </div>
                </div>
                <Button
                  size="lg"
                  className="w-full"
                  onClick={handleAddToCart}
                  disabled={adding}
                >
                  {adding ? 'Adding...' : 'Add to Cart'}
                </Button>
              </div>
            )}

            {/* SKU */}
            {product.sku && (
              <div className="pt-6 border-t">
                <p className="text-sm text-muted-foreground">
                  SKU: <span className="font-mono">{product.sku}</span>
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Reviews Section */}
        {product.reviews && product.reviews.length > 0 && (
          <div className="mt-16 pt-12 border-t">
            <h2 className="text-2xl font-bold mb-6 text-foreground">
              Customer Reviews
            </h2>
            <div className="space-y-6">
              {product.reviews.map((review: any) => (
                <div key={review.id} className="border rounded-lg p-6">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={16}
                          className={i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {review.comment && (
                    <p className="text-foreground">{review.comment}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
