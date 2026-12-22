# PROJECT_STATUS — Pulse

**Session 2026-12-22 — PayPal sandbox keys stored; Wise & Payoneer setup step retired.** The owner supplied PayPal credentials (stored at `~/.config/mercenta/paypal.env`, outside every repo, never printed) and a read-only token check confirmed they are **SANDBOX** (sandbox host HTTP 200, live host HTTP 401 invalid_client). Because they do not start with `sb-`, the old prefix rule would have called them LIVE; PayPal environment is now decided by **asking PayPal** (`detectPayPalEnvironment` in `server/billing.ts`, sandbox host first then live host). The Admin Setup wizard's "4. Wise & Payoneer" step was removed (owner decision 2026-12-22 — Wise and Payoneer are backend rails behind Stripe and PayPal and need no setup): `/api/admin/setup/wise`, `fetchWiseBalances` and `WISE_API_TOKEN` are gone with an absence guard. PR #6 merged (`cc197b8`); `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` set as Fly secrets and applied by the deploy; live `https://pulse.mercenta.co.uk/api/health` → ok, live bundle carries **0** occurrences of "Wise & Payoneer". Gates: `tsc` 0 · vitest **63/63** · build ok · validate ok; new `tests/paypal-environment.test.ts` (6 tests) mutation-proved twice (sandbox probe disabled → 1 failed; `fetchWiseBalances` planted → 1 failed; restored byte-identical sha256 `4d49eb73…`).

PLAIN SUMMARY (OWNER-FACING): Pulse is built, tested and live on the internet.
All eight build phases are DONE. The code lives at github.com/Mercenta-Partners/pulse
and the app runs at https://pulse-mercenta.fly.dev (London). To put it on
pulse.mercenta.co.uk, add one DNS record (a line in your domain settings that
points the name at the server): an "A" record pointing pulse → 213.188.198.199.

## Phase checklist (updated 2026-12-22)

- [x] Phase 1 — Toolchain, deps, scripts (`server`, `test`, `validate`) — DONE
- [x] Phase 2 — `pulse.*` Postgres schema + dual storage adapter (`server/db.ts`,
      in-memory fallback, AES-256-GCM credential encryption) — DONE
- [x] Phase 3 — Admin wiring: no preview bypass exists; `/api/admin/*` gated by
      SUPER_ADMIN_EMAIL + password/OTP + signed HTTP-only JWT; 4-step Setup
      Wizard endpoints (SP-API / Stripe / PayPal / Email) save AES-256
      encrypted keys and provision live (or simulate on test keys); KPI strip,
      subscriber actions (VAT toggle, grant free, suspend, 1-click refund via
      real Stripe/PayPal refund APIs), leads promote — DONE
- [x] Phase 4 — SP-API across all 21 marketplaces: 6h asin_cache, 60/hr rate
      limit (240 for Brand Partners), exponential backoff on 429, BSR-to-sales
      power-law regression + 7-dim LQS + unit economics (amazon-omniscient),
      deterministic fallback synthesis — DONE
- [x] Phase 5 — Auth + billing: `/api/auth/*`, `/api/billing/*`, strict /app
      gating with preserved search query, Stripe Checkout + PayPal (£19/mo,
      £15/mo annual), 7-day guarantee window, partner free access, Manage
      Billing portal, `invoice.payment_failed` → past_due grace — DONE
- [x] Phase 6 — Email engine (10 locales incl. RTL Arabic) + 6-hour alert
      worker (Buy Box change / hijacker / stockout / price drop) — DONE
- [x] Phase 7 — Open-source files: LICENSE (MIT, Mercenta Partners Ltd),
      README (architecture diagram, 21 markets, quickstart, .env guide,
      Fly.io), CONTRIBUTING, SECURITY (hello@mercenta.co.uk), .env.example
      (placeholders only), CI workflow, issue/PR templates, hardened
      `scripts/validate.mjs` secret scanner — DONE
- [x] Phase 8 — 0-error gate (tsc=0 lint=0 build=0 test=0 [53 passed]
      validate=0), pushed to Mercenta-Partners/pulse (repo already transferred;
      topics applied), deployed `pulse-mercenta` to Fly.io lhr with cert for
      pulse.mercenta.co.uk — DONE

## Live deployment facts (updated 2026-12-22, zero-cost networking)

- App: pulse-mercenta (org mercenta-partners), region lhr, 2 machines, health passing
- URL: https://pulse-mercenta.fly.dev — /api/health returns ok, 21 marketplaces
- IPs: **shared IPv4 66.241.124.120 (free)** + dedicated IPv6
  2a09:8280:1::267:22bc:0 (free). The $2/mo dedicated IPv4 213.188.198.199 was
  **released on 2026-12-22** — address cost is now £0. §REPOINTED: earlier
  entries naming 213.188.198.199 as the A-record target are historical.
- DNS (owner-managed in cPanel, nameservers dns1/dns2.namecheaphosting.com):
  - A record pulse → 66.241.124.120 (verified live via 1.1.1.1 + authoritative NS)
  - TXT _fly-ownership.pulse → "app-no269r6" (verified live; Fly ownership proof
    required for shared-IP certificates)
- Certificate for pulse.mercenta.co.uk: **Issued** (Let's Encrypt,
  rsa-2048 + ecdsa-p384, expires in ~2 months, auto-renews). Verified live on
  2026-12-22: https://pulse.mercenta.co.uk/api/health returns
  {"status":"ok","storage":"memory","marketplaces":21}; frontend 200;
  /api/admin gate 401. Issuance completed via the owner-added CNAME
  _acme-challenge.pulse → pulse.mercenta.co.uk.no269r6.flydns.net.
- Secrets set on Fly: ENCRYPTION_KEY, ADMIN_JWT_SECRET, SUPER_ADMIN_EMAIL,
  SUPER_ADMIN_PASSWORD (generated — stored at /tmp/pulse-admin-credentials.txt
  on the build machine; move it somewhere safe), APP_URL
- Storage currently in-memory (no DATABASE_URL set); attach Postgres + run
  migrations/001_pulse_schema.sql for persistence
- SECURITY: a Namecheap API key and an FTP password for
  pulse@pulse.mercenta.co.uk were shared in chat during DNS setup — neither is
  stored in this repo; owner should rotate both in Namecheap/cPanel.

## Next actions (owner decisions, not blockers)

1. Save the generated super-admin password from /tmp/pulse-admin-credentials.txt.
2. Rotate the Namecheap API key and the pulse FTP password (shared in chat).
3. Optionally attach a Fly Postgres and set DATABASE_URL for persistence.
4. Stripe is live. PayPal keys supplied 2026-12-22 are **sandbox** (simulated checkout only) — replace with live keys when the owner has them. Wise and Payoneer need no setup (they are backend rails behind Stripe and PayPal). SP-API keys are in `.env.local` / Fly.
