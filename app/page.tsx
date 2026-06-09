import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import ProductCatalog from '@/components/product-catalog'

export const metadata = {
  title: 'TeaTAP - Premium Tea Shop',
  description: 'Discover the finest selection of premium teas and tea accessories',
}

export default async function Home() {
  const session = await auth.api.getSession({ headers: await headers() })

  return (
    <main className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-primary/10 via-background to-background py-20 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl font-bold mb-4 text-foreground">
            Welcome to TeaTAP
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Discover the finest premium teas from around the world
          </p>
          
          {!session?.user ? (
            <div className="flex gap-4 justify-center">
              <Link href="/catalog">
                <Button size="lg">Get Started</Button>
              </Link>
              <Link href="/sign-in">
                <Button size="lg" variant="outline">Sign In</Button>
              </Link>
            </div>
          ) : (
            <div className="flex gap-4 justify-center">
              <Link href="/catalog">
                <Button size="lg">Browse Catalog</Button>
              </Link>
              <Link href="/cart">
                <Button size="lg" variant="outline">View Cart</Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Featured Products Section */}
      {session?.user && (
        <section className="py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-foreground">Featured Products</h2>
            <ProductCatalog />
          </div>
        </section>
      )}

      {/* Features Section */}
      <section className="py-16 px-4 bg-muted/50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold mb-12 text-center text-foreground">Why Choose TeaTAP</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-background p-8 rounded-lg border">
              <div className="text-4xl mb-4">🌿</div>
              <h3 className="text-xl font-semibold mb-2 text-foreground">Premium Quality</h3>
              <p className="text-muted-foreground">Carefully sourced and curated teas from the finest tea gardens worldwide</p>
            </div>
            <div className="bg-background p-8 rounded-lg border">
              <div className="text-4xl mb-4">🎯</div>
              <h3 className="text-xl font-semibold mb-2 text-foreground">Expert Selection</h3>
              <p className="text-muted-foreground">Our tea experts handpick every blend to ensure exceptional taste and quality</p>
            </div>
            <div className="bg-background p-8 rounded-lg border">
              <div className="text-4xl mb-4">⭐</div>
              <h3 className="text-xl font-semibold mb-2 text-foreground">Customer Loyalty</h3>
              <p className="text-muted-foreground">Earn points with every purchase and enjoy exclusive rewards and discounts</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
