# Pulse

Pulse is an open-source global Amazon FBA and Vendor Central 1P market intelligence suite
by [Mercenta Partners](https://mercenta.co.uk). It ships a Vite + React frontend built 100%
on Amazon Cloudscape design components, plus a Node (Express) backend with live Amazon
SP-API wiring, Stripe/PayPal billing, and a 6-hour watchlist alert worker.

## Architecture

```
┌─────────────────────────────┐
│  Browser                    │
│  React 19 + Cloudscape      │
│  /  (landing)               │
│  /app (workspace, gated)    │
│  /admin (super-admin, JWT)  │
└──────────────┬──────────────┘
               │ fetch /api/*
┌──────────────▼──────────────┐
│  Express backend            │
│  /api/sp-api/*  lookups     │──► Amazon SP-API (live when keys set,
│  /api/auth/*    onboarding  │     calibrated fallback otherwise)
│  /api/billing/* checkout    │──► Stripe Checkout / PayPal Subscriptions
│  /api/webhooks/* idempotent │
│  /api/admin/*   JWT-gated   │──► Wise balances · Resend email engine
│  alertWorker (every 6h)     │
└──────────────┬──────────────┘
               │ pulse.* schema (optional)
┌──────────────▼──────────────┐
│  PostgreSQL  (DATABASE_URL) │
│  falls back to in-memory    │
│  storage when omitted       │
└─────────────────────────────┘
```

## 21 global marketplaces

UK · US · DE · FR · IT · ES · NL · SE · PL · BE · CA · MX · BR · AU · JP · SG · IN · AE · SA · TR · EG

## Quickstart (2 commands)

```bash
npm install
npm run dev        # frontend on :3000
```

Run the API backend (optional — the frontend falls back to the calibrated sample dataset):

```bash
npm run server     # Express API + static frontend on :3000
```

No database or API keys are required to run, review, or test Pulse — every
external integration degrades gracefully to a clearly-labelled simulation.

## .env guide

Copy `.env.example` to `.env` and fill in only what you need:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (omit for in-memory storage) |
| `ENCRYPTION_KEY` | AES-256 key for at-rest credential encryption |
| `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` | The one /admin account |
| `ADMIN_JWT_SECRET` | Signs the HTTP-only admin JWT |
| `LWA_APP_ID` / `LWA_CLIENT_SECRET` / `SP_API_REFRESH_TOKEN` | Amazon SP-API (optional) |
| `STRIPE_SECRET_KEY` | Stripe checkout + refunds (optional) |
| `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` | PayPal subscriptions (optional) |
| `EMAIL_API_KEY` | Resend-compatible email engine key (optional) |
| `APP_URL` | Public URL for webhooks + checkout redirects |

Apply the database schema (only when using Postgres):

```bash
psql "$DATABASE_URL" -f migrations/001_pulse_schema.sql
```

## Testing & validation

```bash
npm run lint       # tsc --noEmit, 0 errors required
npm run build      # vite production build
npm test           # vitest (unit + API integration)
npm run validate   # repo hygiene + secret scan
```

## Fly.io deployment

```bash
fly launch --no-deploy            # uses the committed Dockerfile + fly.toml
fly secrets set ENCRYPTION_KEY=... ADMIN_JWT_SECRET=... -a pulse-mercenta
fly deploy -a pulse-mercenta
fly certs add pulse.mercenta.co.uk -a pulse-mercenta
```

The app is configured for the London (`lhr`) region with `auto_stop_machines`
and a `/api/health` check.

## Dependency licences

All runtime dependencies are MIT or Apache-2.0 licensed: `express` (MIT),
`cors` (MIT), `amazon-sp-api` (MIT), `stripe` (MIT), `@paypal/checkout-server-sdk`
(Apache-2.0 compatible), `pg` (MIT), `papaparse` (MIT), `react` (MIT),
`@cloudscape-design/components` (Apache-2.0), `vite` (MIT), `vitest` (MIT).

## License

MIT © Mercenta Partners Ltd — see [LICENSE](LICENSE).
