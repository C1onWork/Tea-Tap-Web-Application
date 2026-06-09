import { betterAuth } from 'better-auth'
import { pool } from '@/lib/db'

// Determine baseURL - only use BETTER_AUTH_URL if it's a valid URL
let baseURL = process.env.V0_RUNTIME_URL || 'http://localhost:3000'
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  baseURL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
} else if (process.env.VERCEL_URL) {
  baseURL = `https://${process.env.VERCEL_URL}`
}

export const auth = betterAuth({
  database: pool,
  baseURL,
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  trustedOrigins: [
    ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
    ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
    ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
      : []),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
  },
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          // In dev (v0 preview iframe), force cross-site cookies so the
          // session cookie is stored by the browser.
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
})
