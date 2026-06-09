# TeaTAP - Coffee Milk Tea Shop Web Application

A modern, full-stack web application for managing a Coffee and Milk tea shop with POS, inventory, analytics, and loyalty program features.

## Features

- **🛍️ Product Catalog** — Browse and filter premium tea products
- **🛒 Shopping Cart** — Add items to cart with real-time updates
- **💳 POS System** — Process transactions and manage sales
- **📦 Inventory Management** — Track stock levels and low-stock alerts
- **📊 Analytics Dashboard** — View sales metrics and business insights
- **🎫 Loyalty Program** — Customer rewards and point tracking
- **🔐 Authentication** — Secure user registration and sign-in
- **👥 Role-Based Access** — Admin, inventory manager, cashier, and customer roles
- **⭐ Product Reviews** — Customer ratings and reviews

## Tech Stack

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes, Server Actions
- **Database:** PostgreSQL with Drizzle ORM
- **Authentication:** Better Auth
- **UI Components:** Shadcn/ui, Radix UI
- **State Management:** Zustand
- **Analytics:** Recharts

## Prerequisites

- Node.js 18+ with pnpm
- PostgreSQL 14+
- Git

## Installation

1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/tea-tap-web-application.git
cd tea-tap-web-application
```

2. Install dependencies:
```bash
pnpm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Create a `.env` file with:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/teatap"
BETTER_AUTH_URL="http://localhost:3000"
NODE_ENV="development"
```

4. Set up PostgreSQL database:
```bash
psql -U postgres -c "CREATE DATABASE teatap;"
```

5. Run the development server:
```bash
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
tea-tap-web-application/
├── app/                    # Next.js app directory
│   ├── actions/           # Server actions for database operations
│   ├── api/               # API routes (auth)
│   ├── admin/             # Admin dashboard pages
│   ├── analytics/         # Analytics dashboard
│   ├── catalog/           # Product catalog page
│   ├── cart/              # Shopping cart page
│   ├── orders/            # Orders management
│   ├── pos/               # Point of Sale interface
│   ├── loyalty/           # Loyalty program
│   ├── sign-in/           # Authentication pages
│   └── sign-up/
├── components/            # Reusable React components
│   ├── ui/               # UI component library
│   ├── auth-form.tsx     # Authentication form
│   ├── header.tsx        # Navigation header
│   └── product-catalog.tsx
├── lib/                   # Utility functions and configuration
│   ├── auth.ts           # Better Auth setup
│   ├── auth-client.ts    # Client-side auth
│   ├── db/               # Database configuration and schema
│   └── utils.ts
├── public/               # Static assets
└── package.json
```

## Key Pages & Routes

| Route | Description | Auth Required |
|-------|-------------|---|
| `/` | Homepage | No |
| `/catalog` | Browse products | No |
| `/cart` | Shopping cart | Yes |
| `/orders` | Order history | Yes |
| `/pos` | Point of Sale | Yes (Cashier+) |
| `/admin` | Admin dashboard | Yes (Admin only) |
| `/analytics` | Sales analytics | Yes (Admin+) |
| `/loyalty` | Loyalty rewards | Yes |
| `/sign-in` | Sign in page | No |
| `/sign-up` | Create account | No |

## User Roles

- **Customer** — Browse catalog, place orders, earn loyalty points
- **Cashier** — Process POS transactions
- **Inventory Manager** — Manage product stock and inventory
- **Admin** — Full access to all features, user management, analytics

## Development

### Available Scripts

```bash
pnpm run dev      # Start development server
pnpm run build    # Build for production
pnpm run start    # Start production server
pnpm run lint     # Run ESLint
```

### Database Migrations

To run database migrations (if set up):
```bash
pnpm run db:migrate
```

## API Endpoints

### Authentication
- `POST /api/auth/sign-up` — Create new account
- `POST /api/auth/sign-in` — Sign in to account
- `POST /api/auth/sign-out` — Sign out

### Products (Server Actions)
- `getProducts()` — Fetch all active products
- `getProductById(id)` — Fetch single product details
- `createProduct(data)` — Create new product (Admin only)
- `updateProduct(id, data)` — Update product (Admin only)

## Configuration

### Environment Variables

```env
DATABASE_URL           # PostgreSQL connection string
BETTER_AUTH_URL        # Base URL for authentication (http://localhost:3000 for dev)
NODE_ENV              # Environment mode (development/production)
```

## Troubleshooting

### Database Connection Error
- Ensure PostgreSQL is running
- Check `DATABASE_URL` in `.env` matches your local setup
- Verify the `teatap` database exists

### Authentication Not Working
- Clear browser cookies
- Ensure `BETTER_AUTH_URL` is correct
- Check database tables are created

### "Get Started" Button Redirects
- This is expected behavior — anonymous users can browse catalog
- Sign-in required only for cart/orders/admin features

## Future Enhancements

- Payment gateway integration (Stripe/Square)
- Email notifications
- Inventory auto-reordering
- Advanced reporting
- Mobile app

## License

Private - TeaTAP Project

## Contact

For questions or support, please contact the development team.
