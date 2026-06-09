'use client'

import { useEffect, useState } from 'react'
import { getInventoryStatus, updateInventory } from '@/app/actions/admin'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { toast } from 'sonner'
import { AlertCircle } from 'lucide-react'

export default function AdminInventoryPage() {
  const [inventoryItems, setInventoryItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingQuantity, setEditingQuantity] = useState('')

  useEffect(() => {
    fetchInventory()
  }, [])

  const fetchInventory = async () => {
    setLoading(true)
    try {
      const data = await getInventoryStatus()
      setInventoryItems(data)
    } catch (error) {
      toast.error('Failed to load inventory')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveQuantity = async (productId: string, newQuantity: number) => {
    try {
      await updateInventory(productId, newQuantity, 'admin_adjustment')
      toast.success('Inventory updated')
      fetchInventory()
      setEditingId(null)
    } catch (error) {
      toast.error('Failed to update inventory')
    }
  }

  const lowStockItems = inventoryItems.filter(
    (item) => item.quantity <= item.threshold
  )

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Inventory Management</h1>
            <p className="text-muted-foreground mt-2">
              Update stock levels for your products
            </p>
          </div>
          <Link href="/admin">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
        </div>

        {/* Low Stock Alert */}
        {lowStockItems.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-8">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-red-600 mt-0.5" size={24} />
              <div>
                <h3 className="font-semibold text-red-900 mb-1">
                  {lowStockItems.length} Item{lowStockItems.length !== 1 ? 's' : ''} Low on Stock
                </h3>
                <p className="text-sm text-red-800">
                  Please restock the following items to maintain adequate inventory levels.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Inventory Table */}
        <div className="bg-card border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    Product Name
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    Current Stock
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    Low Stock Threshold
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {inventoryItems.map((item) => {
                  const isLowStock = item.quantity <= item.threshold
                  const isEditing = editingId === item.productId

                  return (
                    <tr
                      key={item.productId}
                      className={`border-b hover:bg-muted/50 ${isLowStock ? 'bg-red-50/30' : ''}`}
                    >
                      <td className="px-6 py-4 text-sm font-medium text-foreground">
                        {item.productName}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            value={editingQuantity}
                            onChange={(e) => setEditingQuantity(e.target.value)}
                            className="w-20 px-2 py-1 border rounded bg-background text-foreground"
                            autoFocus
                          />
                        ) : (
                          <span className="font-semibold text-foreground">
                            {item.quantity}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {item.threshold}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {isLowStock ? (
                          <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            Low Stock
                          </span>
                        ) : (
                          <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            In Stock
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {isEditing ? (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() =>
                                handleSaveQuantity(
                                  item.productId,
                                  parseInt(editingQuantity)
                                )
                              }
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingId(item.productId)
                              setEditingQuantity(item.quantity.toString())
                            }}
                          >
                            Edit
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  )
}
