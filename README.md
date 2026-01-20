# Word Unwind Daily

A 5-minute "Shutdown Ritual" experience that pairs a calm word-find micro-puzzle with reactive audio that subtly evolves as you find words—no timers, no streaks, no pressure.

## File Structure

```
word-unwind-daily/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── stripe/
│   │   │       ├── checkout/route.ts    # Stripe checkout session creation
│   │   │       └── webhook/route.ts     # Stripe webhook handler
│   │   ├── auth/
│   │   │   └── callback/route.ts        # OAuth callback handler
│   │   ├── play/
│   │   │   └── [ritualId]/page.tsx      # Puzzle play page
│   │   ├── rituals/
│   │   │   └── page.tsx                 # Ritual picker page
│   │   ├── globals.css                  # Global styles
│   │   ├── layout.tsx                   # Root layout with header
│   │   └── page.tsx                     # Landing page
│   ├── components/
│   │   ├── GoogleAuth.tsx               # Google OAuth component
│   │   ├── Header.tsx                   # Navigation header
│   │   ├── SoftPaywall.tsx              # Premium paywall + signup prompts
│   │   └── StoreInitializer.tsx         # Zustand store initializer
│   ├── data/
│   │   └── rituals.json                 # Embedded ritual definitions
│   ├── lib/
│   │   ├── audio.ts                     # Reactive audio engine (Web Audio API)
│   │   ├── puzzle.ts                    # Puzzle generator (seeded RNG)
│   │   ├── storage.ts                   # localStorage utilities
│   │   ├── supabase-auth.ts             # Shared auth client (hardcoded)
│   │   └── supabase-data.ts             # App-specific data client (env-based)
│   └── stores/
│       └── gameStore.ts                 # Zustand game state store
├── supabase/
│   ├── schema.sql                       # Database schema
│   ├── rls.sql                          # Row Level Security policies
│   └── migrate.js                       # Migration runner script
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── next.config.mjs
```

## Database Schema (Supabase SQL)

```sql
-- User Progress
CREATE TABLE user_progress (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  sessions_completed INTEGER DEFAULT 0,
  rituals_completed JSONB DEFAULT '{}',
  settings JSONB,
  last_played_ritual TEXT,
  last_played_seed INTEGER,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);

-- Favorites
CREATE TABLE favorites (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  ritual_id TEXT NOT NULL,
  created_at TIMESTAMPTZ,
  UNIQUE(user_id, ritual_id)
);

-- Entitlements (premium purchases)
CREATE TABLE entitlements (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  product_id TEXT NOT NULL,
  type TEXT CHECK (type IN ('one_time', 'subscription')),
  status TEXT CHECK (status IN ('active', 'cancelled', 'expired')),
  stripe_session_id TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  UNIQUE(user_id, product_id)
);

-- Subscriptions (Stripe webhook tracking)
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  stripe_session_id TEXT,
  status TEXT,
  type TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

## API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/stripe/checkout` | POST | Creates Stripe checkout session for premium purchase |
| `/api/stripe/webhook` | POST | Handles Stripe webhook events (checkout.session.completed, subscription updates) |
| `/auth/callback` | GET | Handles Google OAuth callback and session exchange |

## UI Pages

| Page | Route | Description |
|------|-------|-------------|
| Landing | `/` | Value proposition, "Try it now" CTA |
| Rituals | `/rituals` | Category-based ritual picker with favorites |
| Play | `/play/[ritualId]` | Word puzzle with reactive audio |

## Environment Variables

### Used (from Vercel shared team):
- `NEXT_PUBLIC_SUPABASE_URL` - App-specific Supabase URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - App-specific Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY` - App-specific Supabase service role (server only)
- `STRIPE_SECRET_KEY` - Stripe secret key (server only)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook secret (optional)

### New/Project-specific:
- `NEXT_PUBLIC_APP_URL` - Set to `https://word-unwind-daily.vercel.app`
- `NEXT_PUBLIC_STRIPE_PREMIUM_PRICE_ID` - Stripe price ID for premium library (optional, hides upgrade UI if missing)
- `NEXT_PUBLIC_STRIPE_PACK1_PRICE_ID` - Stripe price ID for additional pack (optional)

### Hardcoded (shared auth):
- Shared Supabase auth instance is hardcoded in `lib/supabase-auth.ts`

## Services

### ACTIVE:
- **Next.js 14** (App Router) - Framework
- **Tailwind CSS** - Styling
- **Supabase** (shared) - Authentication (Google OAuth)
- **Supabase** (app-specific) - Data storage (if env vars configured)
- **Stripe** - Payments (if env vars configured)
- **Vercel** - Deployment

### INACTIVE (needs setup):
- **App-specific Supabase** - Requires `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Features: cloud sync, progress persistence.
- **Stripe payments** - Requires `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`. Features: premium library purchase.
- **Premium pricing** - Requires `NEXT_PUBLIC_STRIPE_PREMIUM_PRICE_ID`. Features: upgrade button visibility.

## Local Development

```bash
npm install
npm run dev
```

## Deployment

```bash
git init
gh repo create word-unwind-daily --public --source=. --remote=origin
git add . && git commit -m "Initial build" && git push -u origin main
npx vercel --yes
npx vercel --prod
vercel git connect
```

## Run Migrations

After deploying and getting `DATABASE_URL` from Vercel MCP:
```bash
DATABASE_URL=your-connection-string node supabase/migrate.js
```
