# Bot state machine

Implemented in `packages/whatsapp/src/state-machine.ts` as `ConversationStateMachine`.

## Flow

```
NEW → WAITING_COMPANY_NAME → … → WAITING_WEBSITE
  → WAITING_LOGO → WAITING_STAMP → WAITING_SIGNATURE
  → WAITING_SUBSCRIPTION → WAITING_TEMPLATE → READY
```

Invoice flow from READY:

```
WAITING_CUSTOMER → WAITING_DESCRIPTION → WAITING_AMOUNT
  → WAITING_CONFIRMATION → GENERATING_INVOICE → READY
```

## Global commands

`menu`, `aide`/`help`, `annuler`, `retour`, greetings.

Unknown input never crashes — replies with a clarification prompt.

## Side effects

Handled by `apps/web/src/lib/bot-engine.ts`: create org, save assets, activate subscription, set template, create invoice + PDF job + payment link.
