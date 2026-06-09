import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLoyaltyProfile, getAvailableCoupons } from '@/app/actions/loyalty'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Gift, TrendingUp } from 'lucide-react'

export const metadata = {
  title: 'Loyalty Program - TeaTAP',
  description: 'View your loyalty points and available rewards',
}

export default async function LoyaltyPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')

  const [loyaltyProfile, coupons] = await Promise.all([
    getLoyaltyProfile(),
    getAvailableCoupons(),
  ])

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'gold':
        return 'from-yellow-400 to-yellow-600'
      case 'silver':
        return 'from-gray-300 to-gray-500'
      default:
        return 'from-amber-600 to-amber-800'
    }
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-2 text-foreground">Loyalty Program</h1>
        <p className="text-muted-foreground mb-8">
          Earn points with every purchase and unlock exclusive rewards
        </p>

        {loyaltyProfile ? (
          <div className="space-y-8">
            {/* Member Card */}
            <div className={`bg-gradient-to-r ${getTierColor(loyaltyProfile.tier)} rounded-lg p-8 text-white shadow-lg`}>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <p className="text-sm opacity-90">Member Tier</p>
                  <h2 className="text-4xl font-bold capitalize">
                    {loyaltyProfile.tier}
                  </h2>
                </div>
                <Gift size={48} className="opacity-80" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm opacity-90">Total Points</p>
                  <p className="text-3xl font-bold">{loyaltyProfile.points}</p>
                </div>
                <div>
                  <p className="text-sm opacity-90">Total Spent</p>
                  <p className="text-3xl font-bold">
                    ${Number(loyaltyProfile.totalSpent).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            {/* Tier Benefits */}
            <div>
              <h3 className="text-2xl font-bold mb-6 text-foreground">Tier Benefits</h3>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-card border rounded-lg p-6">
                  <h4 className="font-semibold text-foreground mb-2">Bronze</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>1 point per dollar</li>
                    <li>Birthday bonus</li>
                    <li>Early access to sales</li>
                  </ul>
                </div>
                <div className="bg-card border rounded-lg p-6">
                  <h4 className="font-semibold text-foreground mb-2">Silver ($500+)</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>1.5 points per dollar</li>
                    <li>Free shipping</li>
                    <li>Exclusive products</li>
                  </ul>
                </div>
                <div className="bg-card border rounded-lg p-6">
                  <h4 className="font-semibold text-foreground mb-2">Gold ($1000+)</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>2 points per dollar</li>
                    <li>VIP customer support</li>
                    <li>Premium member events</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Points Redemption */}
            <div>
              <h3 className="text-2xl font-bold mb-6 text-foreground">Redeem Points</h3>
              <div className="bg-card border rounded-lg p-8">
                <div className="space-y-4">
                  <div className="bg-muted p-4 rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">Available Balance</p>
                    <p className="text-3xl font-bold text-primary">
                      ${(loyaltyProfile.points / 100).toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {loyaltyProfile.points} points = ${(loyaltyProfile.points / 100).toFixed(2)} credit
                    </p>
                  </div>
                  <Button disabled className="w-full" size="lg">
                    Redemption coming soon
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-card border rounded-lg p-12 text-center">
            <TrendingUp className="mx-auto mb-4 text-primary" size={48} />
            <h3 className="text-2xl font-bold mb-2 text-foreground">
              Join Our Loyalty Program
            </h3>
            <p className="text-muted-foreground mb-6">
              Start earning points with your next purchase and unlock exclusive rewards
            </p>
            <Link href="/catalog">
              <Button>Start Shopping</Button>
            </Link>
          </div>
        )}

        {/* Available Coupons */}
        {coupons.length > 0 && (
          <div className="mt-12">
            <h3 className="text-2xl font-bold mb-6 text-foreground">Available Coupons</h3>
            <div className="grid md:grid-cols-2 gap-6">
              {coupons.map((c) => (
                <div key={c.id} className="bg-card border rounded-lg p-6">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-bold text-lg text-foreground">
                        {c.discountType === 'percentage'
                          ? `${c.discountValue}% Off`
                          : `$${Number(c.discountValue).toFixed(2)} Off`}
                      </h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        Code: <span className="font-mono font-bold">{c.code}</span>
                      </p>
                    </div>
                  </div>
                  {c.description && (
                    <p className="text-sm text-muted-foreground mb-3">
                      {c.description}
                    </p>
                  )}
                  {c.expiresAt && (
                    <p className="text-xs text-muted-foreground mb-3">
                      Expires: {new Date(c.expiresAt).toLocaleDateString()}
                    </p>
                  )}
                  <Button size="sm" variant="outline" className="w-full">
                    Copy Code
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
