import ProductCatalog from '@/components/product-catalog'

export const metadata = {
  title: 'Browse Catalog - TeaTAP',
  description: 'Browse our complete collection of premium teas',
}

export default async function CatalogPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-2 text-foreground">Browse Our Collection</h1>
        <p className="text-muted-foreground mb-8">
          Explore our premium selection of teas sourced from around the world
        </p>
        <ProductCatalog />
      </div>
    </main>
  )
}
