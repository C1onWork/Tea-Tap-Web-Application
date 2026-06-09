'use client'

import { useEffect, useState } from 'react'
import { auth } from '@/lib/auth'
import { getProducts, createProduct, updateProduct, deleteProduct } from '@/app/actions/products'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { toast } from 'sonner'
import { Trash2, Edit } from 'lucide-react'

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'Tea',
    price: '',
    cost: '',
    sku: '',
    image: '',
  })

  useEffect(() => {
    fetchProducts()
  }, [])

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const data = await getProducts()
      setProducts(data)
    } catch (error) {
      toast.error('Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const priceNum = parseFloat(formData.price)
      const costNum = formData.cost ? parseFloat(formData.cost) : undefined

      if (isNaN(priceNum)) {
        toast.error('Invalid price')
        return
      }

      if (editingId) {
        await updateProduct(editingId, {
          name: formData.name,
          description: formData.description,
          category: formData.category,
          price: priceNum,
          cost: costNum,
          sku: formData.sku,
          image: formData.image,
        })
        toast.success('Product updated')
      } else {
        await createProduct({
          name: formData.name,
          description: formData.description,
          category: formData.category,
          price: priceNum,
          cost: costNum,
          sku: formData.sku,
          image: formData.image,
        })
        toast.success('Product created')
      }

      setFormData({
        name: '',
        description: '',
        category: 'Tea',
        price: '',
        cost: '',
        sku: '',
        image: '',
      })
      setEditingId(null)
      setShowForm(false)
      fetchProducts()
    } catch (error) {
      toast.error('Failed to save product')
    }
  }

  const handleEdit = (product: any) => {
    setFormData({
      name: product.name,
      description: product.description || '',
      category: product.category,
      price: product.price.toString(),
      cost: product.cost?.toString() || '',
      sku: product.sku || '',
      image: product.image || '',
    })
    setEditingId(product.id)
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return
    
    try {
      await deleteProduct(id)
      toast.success('Product deleted')
      fetchProducts()
    } catch (error) {
      toast.error('Failed to delete product')
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Manage Products</h1>
            <p className="text-muted-foreground mt-2">Add, edit, or delete products</p>
          </div>
          <Link href="/admin">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
        </div>

        {!showForm ? (
          <Button
            className="mb-8"
            onClick={() => {
              setShowForm(true)
              setEditingId(null)
              setFormData({
                name: '',
                description: '',
                category: 'Tea',
                price: '',
                cost: '',
                sku: '',
                image: '',
              })
            }}
          >
            Add New Product
          </Button>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-card border rounded-lg p-8 mb-12 max-w-2xl"
          >
            <h2 className="text-2xl font-bold mb-6 text-foreground">
              {editingId ? 'Edit Product' : 'Add New Product'}
            </h2>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg bg-background text-foreground"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg bg-background text-foreground"
                  rows={4}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Category *
                  </label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg bg-background text-foreground"
                  >
                    <option>Tea</option>
                    <option>Coffee</option>
                    <option>Accessories</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg bg-background text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Price *
                  </label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg bg-background text-foreground"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Cost
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.cost}
                    onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg bg-background text-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Image URL
                </label>
                <input
                  type="url"
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg bg-background text-foreground"
                  placeholder="https://example.com/image.jpg"
                />
              </div>
            </div>

            <div className="flex gap-4 mt-8">
              <Button type="submit">
                {editingId ? 'Update Product' : 'Create Product'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {/* Products List */}
        <div className="bg-card border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    Price
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    SKU
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b hover:bg-muted/50">
                    <td className="px-6 py-4 text-sm font-medium text-foreground">
                      {p.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {p.category}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-primary">
                      ${Number(p.price).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm font-mono text-muted-foreground">
                      {p.sku}
                    </td>
                    <td className="px-6 py-4 text-sm flex gap-2">
                      <button
                        onClick={() => handleEdit(p)}
                        className="text-primary hover:text-primary/80"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="text-destructive hover:text-destructive/80"
                      >
                        <Trash2 size={18} />
                      </button>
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
