# Architecture

WhatsInvoice is a modular monorepo. The domain never depends directly on GOWA or SimplyPaye.

## Layers

1. **Transport** — Next.js API routes, WhatsApp webhooks, public pay page
2. **Application** — bot engine, payment orchestration, admin APIs
3. **Domain** — invoices, subscriptions, conversations, RBAC
4. **Adapters** — WhatsAppProvider, PaymentProvider, StorageProvider
5. **Infrastructure** — Postgres (Neon/local), local/S3 storage, in-DB job queue

## Multi-tenancy

Every business row carries `organization_id`. Admin APIs derive org context from the authenticated session (or impersonation), never from a client-supplied org id alone.

## Jobs

`apps/worker` polls the `jobs` table. Job types: `generate_pdf`, `send_whatsapp`, `process_payment_webhook`, `send_payment_notification`, `cleanup_assets`, `subscription_renewal`, `retry_failed_webhook`.

Replace with Redis/BullMQ later without changing domain services.
