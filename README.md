# WhatsInvoice

African fintech SaaS: create, brand, and send invoices from WhatsApp, then collect Mobile Money payments.

## Architecture

```text
apps/
  web/       Next.js App Router (admin dashboard + public pay page + API)
  worker/    Background jobs (PDF, WhatsApp send, retries)

packages/
  db/          Drizzle schema, migrations, seed
  auth/        Password hashing, sessions, RBAC helpers
  whatsapp/    WhatsAppProvider + ConversationStateMachine + mocks
  payments/    PaymentProvider + MockPaymentProvider + SimplyPaye stub
  storage/     S3-compatible StorageProvider + LocalStorageProvider
  invoices/    Numbering, totals, branding, PDF service
  templates/   MODERN / CLASSIC / PREMIUM / MINIMAL React templates
  logger/      Structured JSON logging + sanitizer
  shared/      Errors, phone E.164, money, ids, constants
  config/      Zod-validated environment
```

**External providers are swappable.** Domain code depends on interfaces, not GOWA or SimplyPaye.

| Provider | Status |
|----------|--------|
| MockWhatsAppProvider | Ready (default) |
| GowaWhatsAppProvider | Adapter stub — needs official endpoints |
| MockPaymentProvider | Ready (default) |
| SimplyPayeProvider | Adapter stub — needs official endpoints |
| LocalStorageProvider | Ready (default) |
| S3CompatibleStorageProvider | Stub until AWS SDK wired |

## Prerequisites

- Node.js >= 20
- pnpm 9.15+
- PostgreSQL 16 (Docker Compose **or** Homebrew)

## Quick start

```bash
# 1. Install
pnpm install

# 2. Environment
cp .env.example .env
cp .env.local.example apps/web/.env.local

# 3. Database — option A: Docker
docker compose -f docker-compose.dev.yml up -d postgres

# 3. Database — option B: Homebrew
# brew install postgresql@16 && brew services start postgresql@16
# createuser -s whatsinvoice && createdb -O whatsinvoice whatsinvoice
# psql -d postgres -c "ALTER USER whatsinvoice WITH PASSWORD 'whatsinvoice';"

# 4. Schema + seed
export DATABASE_URL=postgresql://whatsinvoice:whatsinvoice@127.0.0.1:5432/whatsinvoice
pnpm -r --filter "./packages/*" build
pnpm --filter @whatsinvoice/db exec drizzle-kit push --force
pnpm db:seed

# 5. Run
pnpm dev            # web on :3000
pnpm dev:worker     # job worker
```

Admin login (seed):

- Email: `admin@whatsinvoice.com`
- Password: `ChangeMeNow!123`

## Scripts

| Script | Description |
|--------|-------------|
| `pnpm dev` | Next.js web |
| `pnpm dev:worker` | Job worker |
| `pnpm build` | Build all |
| `pnpm typecheck` | TypeScript across workspace |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest unit tests |
| `pnpm db:generate` | Generate Drizzle migrations |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:push` | Push schema (dev) |
| `pnpm db:seed` | Seed demo data |
| `pnpm db:studio` | Drizzle Studio |

## Simulate WhatsApp bot (no GOWA)

```bash
curl -X POST http://localhost:3000/api/bot/simulate \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+243899999999","text":"bonjour"}'
```

Continue the onboarding by sending successive messages to the same endpoint.

Simulate payment webhook (mock):

```bash
curl -X POST http://localhost:3000/api/webhooks/simplypaye \
  -H 'Content-Type: application/json' \
  -d '{"provider":"mock","eventId":"evt_demo_1","eventType":"payment.updated","providerPaymentId":"<id>","status":"SUCCESS"}'
```

## Security

- Never store Mobile Money PIN
- Never put payment credentials in the frontend
- Webhooks must be signature-verified (mock uses explicit mock markers)
- All financial ops use idempotency keys
- Multi-tenant isolation via `organization_id`
- Sensitive fields redacted in logs
- Base64 export is **encoding**, not encryption

## Documentation

- [Architecture](docs/architecture.md)
- [Database](docs/database.md)
- [WhatsApp / GOWA](docs/whatsapp.md)
- [Payments / SimplyPaye](docs/payments.md)
- [Security](docs/security.md)
- [Deployment](docs/deployment.md)
- [Bot state machine](docs/bot-state-machine.md)

## License

Proprietary — all rights reserved.
