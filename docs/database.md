# Database

PostgreSQL via Drizzle ORM. Schema: `packages/db/src/schema/index.ts`.

## Commands

```bash
pnpm db:generate
pnpm db:migrate
pnpm db:push
pnpm db:studio
pnpm db:seed
```

## Key uniqueness

- `invoices (organization_id, invoice_number)`
- `payments.idempotency_key`
- `webhook_events (provider, event_id)`
- `users.phone`, `whatsapp_contacts.phone`
- `customers (organization_id, phone)`

Soft deletes use `deleted_at` where relevant.
