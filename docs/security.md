# Security

## Must never

- Store Mobile Money PIN
- Store plaintext passwords
- Expose API keys to the browser
- Trust WhatsApp/webhook payloads without validation
- Process the same payment/webhook twice
- Authorize using a user/org id from the client body alone
- Log Authorization headers, tokens, secrets, PINs

## Always

- Validate with Zod
- Authorize with RBAC helpers
- Sanitize logs
- Write audit events for sensitive actions
- Rate-limit auth endpoints
- Soft-delete before hard-delete (hard-delete = SUPER_ADMIN only)

## Base64 exports

Base64 is encoding, **not** encryption. Protect exports with permissions.
