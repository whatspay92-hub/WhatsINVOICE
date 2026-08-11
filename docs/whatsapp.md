# WhatsApp / GOWA

## Status

| Implementation | Status |
|----------------|--------|
| `WhatsAppProvider` interface | Done |
| `MockWhatsAppProvider` | Done — default in development |
| `GowaWhatsAppProvider` | Stub — **do not invent endpoints** |
| `MetaCloudWhatsAppProvider` | Stub |

## Missing for real GOWA

Provide official documentation for:

1. Base URL and auth header scheme
2. Send text / document / image / interactive endpoints
3. Mark-as-read endpoint
4. Contact lookup endpoint
5. Webhook payload schema + signature verification

Until then: set `ENABLE_MOCK_WHATSAPP=true` and use `POST /api/bot/simulate` or the GOWA webhook route with mock payloads.

## Webhook

`POST /api/webhooks/gowa`

- Idempotent on `external_message_id`
- Payload sanitized before persistence
- Optional `GOWA_WEBHOOK_SECRET` header check
