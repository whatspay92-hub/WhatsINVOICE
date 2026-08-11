# Payments / SimplyPaye

## Status

| Implementation | Status |
|----------------|--------|
| `PaymentProvider` interface | Done |
| `MockPaymentProvider` | Done — default |
| `SimplyPayeProvider` | Stub — **do not invent endpoints** |

## Env

```
SIMPLYPAYE_BASE_URL=
SIMPLYPAYE_API_KEY=
SIMPLYPAYE_SECRET=
SIMPLYPAYE_WEBHOOK_SECRET=
SIMPLYPAYE_MERCHANT_ID=
```

## Missing for real SimplyPaye

Official docs for:

1. Create payment / Mobile Money Push
2. Get payment status
3. Refund
4. Webhook signature algorithm and headers
5. Idempotency header conventions

## Rules

- Never ask for or store Mobile Money PIN
- Never put credentials in the frontend
- Always verify webhook signatures
- Always use idempotency keys
- Subscription amount comes from `SUBSCRIPTION_AMOUNT_CENTS` (default 100 = 1 USD)
