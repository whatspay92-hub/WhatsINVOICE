import { eq, and, isNull, desc } from 'drizzle-orm';
import {
  users,
  whatsappContacts,
  conversations,
  conversationMessages,
  conversationEvents,
  organizations,
  organizationSettings,
  organizationBranding,
  assets,
  storageObjects,
  subscriptions,
  payments,
  paymentLinks,
  customers,
  invoices,
  invoiceItems,
  invoiceDocuments,
  jobs,
} from '@whatsinvoice/db';
import {
  ConversationStateMachine,
  type BotIncomingMessage,
  type BotReply,
  type ConversationContext,
} from '@whatsinvoice/whatsapp';
import {
  buildInvoiceDraft,
  InvoicePdfService,
} from '@whatsinvoice/invoices';
import {
  createCorrelationId,
  createIdempotencyKey,
  createPublicToken,
  normalizePhone,
  type ConversationState,
} from '@whatsinvoice/shared';
import { buildStorageKey, checksumBuffer } from '@whatsinvoice/storage';
import { getDb } from './db';
import { getPaymentProvider, getStorageProvider, getWhatsAppProvider } from './providers';

const stateMachine = new ConversationStateMachine();
const pdfService = new InvoicePdfService();

export interface ProcessInboundResult {
  conversationId: string;
  organizationId: string | null;
  replies: BotReply[];
  nextState: ConversationState;
}

export async function processInboundMessage(input: {
  phone: string;
  text?: string;
  media?: { mimeType: string; buffer: Buffer; filename?: string };
  buttonId?: string;
  externalMessageId?: string;
}): Promise<ProcessInboundResult> {
  const db = getDb();
  const phone = normalizePhone(input.phone);
  const correlationId = createCorrelationId();

  const { userId, contactId } = await findOrCreateUserAndContact(phone);

  let conversation = await findActiveConversation(contactId, phone);

  if (!conversation) {
    const [created] = await db
      .insert(conversations)
      .values({
        contactId,
        userId,
        phone,
        state: 'NEW',
        status: 'onboarding',
        context: {},
      })
      .returning();
    conversation = created!;
  }

  if (input.externalMessageId) {
    const existing = await db.query.conversationMessages.findFirst({
      where: eq(conversationMessages.externalMessageId, input.externalMessageId),
    });
    if (existing) {
      return {
        conversationId: conversation.id,
        organizationId: conversation.organizationId,
        replies: [],
        nextState: conversation.state as ConversationState,
      };
    }
  }

  await db.insert(conversationMessages).values({
    conversationId: conversation.id,
    organizationId: conversation.organizationId,
    direction: 'inbound',
    messageType: input.media ? 'media' : 'text',
    body: input.text,
    externalMessageId: input.externalMessageId,
    payloadSanitized: { buttonId: input.buttonId },
  });

  const message: BotIncomingMessage = {
    phone,
    text: input.text,
    buttonId: input.buttonId,
    media: input.media,
  };

  const context = (conversation.context ?? {}) as ConversationContext;
  const currentState = conversation.state as ConversationState;

  const result = stateMachine.transition({
    state: currentState,
    context,
    message,
  });

  let organizationId = conversation.organizationId;

  for (const effect of result.sideEffects) {
    if (effect.type === 'create_organization' && !organizationId) {
      organizationId = await handleCreateOrganization(db, userId, phone, result.context);
      await db
        .update(conversations)
        .set({ organizationId, updatedAt: new Date() })
        .where(eq(conversations.id, conversation.id));
    }

    if (effect.type === 'save_asset' && organizationId && input.media) {
      const assetId = await handleSaveAsset(db, organizationId, effect.assetType, input.media);
      const field =
        effect.assetType === 'LOGO'
          ? 'logoAssetId'
          : effect.assetType === 'STAMP'
            ? 'stampAssetId'
            : 'signatureAssetId';
      result.context[field] = assetId;
    }

    if (effect.type === 'activate_subscription' && organizationId) {
      await handleActivateSubscription(db, organizationId, phone, correlationId);
    }

    if (effect.type === 'set_template' && organizationId) {
      await handleSetTemplate(db, organizationId, effect.templateId);
    }

    if (effect.type === 'create_invoice' && organizationId) {
      const invoiceReplies = await handleCreateInvoice(
        db,
        organizationId,
        userId,
        phone,
        result.context,
        correlationId,
      );
      result.replies.push(...invoiceReplies);
    }
  }

  if (organizationId) {
    await syncOrganizationFromContext(db, organizationId, result.context);
  }

  await db
    .update(conversations)
    .set({
      state: result.nextState,
      context: result.context,
      organizationId,
      lastMessageAt: new Date(),
      updatedAt: new Date(),
      status: result.nextState === 'READY' ? 'active' : conversation.status,
    })
    .where(eq(conversations.id, conversation.id));

  await db.insert(conversationEvents).values({
    conversationId: conversation.id,
    organizationId,
    eventType: 'state_transition',
    fromState: currentState,
    toState: result.nextState,
    metadata: { correlationId },
  });

  const wa = getWhatsAppProvider();
  for (const reply of result.replies) {
    await sendReply(wa, phone, reply);
    await db.insert(conversationMessages).values({
      conversationId: conversation.id,
      organizationId,
      direction: 'outbound',
      messageType: reply.type,
      body: reply.body,
      status: 'sent',
    });
  }

  return {
    conversationId: conversation.id,
    organizationId,
    replies: result.replies,
    nextState: result.nextState,
  };
}

async function findOrCreateUserAndContact(phone: string): Promise<{ userId: string; contactId: string }> {
  const db = getDb();

  let user = await db.query.users.findFirst({
    where: and(eq(users.phone, phone), isNull(users.deletedAt)),
  });

  if (!user) {
    const [created] = await db.insert(users).values({ phone }).returning();
    user = created!;
  } else {
    await db.update(users).set({ lastSeenAt: new Date(), updatedAt: new Date() }).where(eq(users.id, user.id));
  }

  let contact = await db.query.whatsappContacts.findFirst({
    where: eq(whatsappContacts.phone, phone),
  });

  if (!contact) {
    const [created] = await db
      .insert(whatsappContacts)
      .values({ phone, userId: user.id })
      .returning();
    contact = created!;
  }

  return { userId: user.id, contactId: contact.id };
}

async function findActiveConversation(contactId: string, phone: string) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(conversations)
    .where(
      and(
        eq(conversations.contactId, contactId),
        eq(conversations.phone, phone),
        isNull(conversations.deletedAt),
      ),
    )
    .orderBy(desc(conversations.updatedAt))
    .limit(1);
  return row;
}

async function syncOrganizationFromContext(
  db: ReturnType<typeof getDb>,
  organizationId: string,
  context: ConversationContext,
): Promise<void> {
  await db
    .update(organizations)
    .set({
      legalName: context.companyName ?? undefined,
      tradeName: context.tradeName ?? undefined,
      rccm: context.rccm ?? undefined,
      nationalId: context.nationalId ?? undefined,
      taxId: context.taxId ?? undefined,
      address: context.address ?? undefined,
      city: context.city ?? undefined,
      country: context.country ?? undefined,
      phone: context.phone ?? undefined,
      email: context.email ?? undefined,
      website: context.website ?? undefined,
      updatedAt: new Date(),
    })
    .where(eq(organizations.id, organizationId));
}

async function handleCreateOrganization(
  db: ReturnType<typeof getDb>,
  userId: string,
  phone: string,
  context: ConversationContext,
): Promise<string> {
  const [org] = await db
    .insert(organizations)
    .values({
      ownerUserId: userId,
      legalName: context.companyName,
      tradeName: context.tradeName,
      rccm: context.rccm,
      nationalId: context.nationalId,
      taxId: context.taxId,
      address: context.address,
      city: context.city,
      country: context.country,
      phone: context.phone ?? phone,
      email: context.email,
      website: context.website,
      onboardingStatus: 'IN_PROGRESS',
      isActive: false,
    })
    .returning();

  await db.insert(organizationSettings).values({ organizationId: org!.id });
  await db.insert(organizationBranding).values({ organizationId: org!.id });

  await db
    .update(whatsappContacts)
    .set({ organizationId: org!.id, updatedAt: new Date() })
    .where(eq(whatsappContacts.phone, phone));

  return org!.id;
}

async function handleSaveAsset(
  db: ReturnType<typeof getDb>,
  organizationId: string,
  assetType: 'LOGO' | 'STAMP' | 'SIGNATURE',
  media: { mimeType: string; buffer: Buffer; filename?: string },
): Promise<string> {
  const storage = getStorageProvider();
  const key = buildStorageKey({
    organizationId,
    type: assetType.toLowerCase(),
    filename: media.filename ?? `${assetType.toLowerCase()}.png`,
  });

  const upload = await storage.upload({
    key,
    body: media.buffer,
    mimeType: media.mimeType,
  });

  const [storageObj] = await db
    .insert(storageObjects)
    .values({
      organizationId,
      bucket: process.env.STORAGE_BUCKET ?? 'whatsinvoice',
      key,
      mimeType: media.mimeType,
      size: upload.size,
      checksum: upload.checksum,
      etag: upload.etag,
    })
    .returning();

  const [asset] = await db
    .insert(assets)
    .values({
      organizationId,
      type: assetType,
      storageKey: key,
      storageObjectId: storageObj!.id,
      mimeType: media.mimeType,
      size: upload.size,
      checksum: upload.checksum,
    })
    .returning();

  const brandingField =
    assetType === 'LOGO' ? 'logoAssetId' : assetType === 'STAMP' ? 'stampAssetId' : 'signatureAssetId';

  await db
    .update(organizationBranding)
    .set({ [brandingField]: asset!.id, updatedAt: new Date() })
    .where(eq(organizationBranding.organizationId, organizationId));

  return asset!.id;
}

async function handleActivateSubscription(
  db: ReturnType<typeof getDb>,
  organizationId: string,
  phone: string,
  correlationId: string,
): Promise<void> {
  const amountCents = Number(process.env.SUBSCRIPTION_AMOUNT_CENTS ?? 100);
  const currency = process.env.SUBSCRIPTION_CURRENCY ?? 'USD';
  const intervalDays = Number(process.env.SUBSCRIPTION_INTERVAL_DAYS ?? 30);

  const [sub] = await db
    .insert(subscriptions)
    .values({
      organizationId,
      planCode: 'monthly_basic',
      amountCents,
      currency,
      status: 'PENDING',
    })
    .returning();

  const paymentProvider = getPaymentProvider();
  const idempotencyKey = createIdempotencyKey('sub');

  const paymentResult = await paymentProvider.createPayment({
    amountCents,
    currency,
    phone,
    method: 'mobile_money',
    description: 'WhatsInvoice abonnement mensuel',
    idempotencyKey,
    metadata: { organizationId, subscriptionId: sub!.id, correlationId },
  });

  const [payment] = await db
    .insert(payments)
    .values({
      organizationId,
      subscriptionId: sub!.id,
      provider: 'mock',
      providerPaymentId: paymentResult.providerPaymentId,
      idempotencyKey,
      amountCents,
      currency,
      status: paymentResult.status,
      method: 'mobile_money',
      phone,
      correlationId,
    })
    .returning();

  if (paymentResult.status === 'SUCCESS') {
    await db
      .update(subscriptions)
      .set({
        status: 'ACTIVE',
        startedAt: new Date(),
        nextBillingAt: new Date(Date.now() + intervalDays * 24 * 60 * 60 * 1000),
        lastPaymentId: payment!.id,
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.id, sub!.id));

    await db
      .update(organizations)
      .set({ isActive: true, onboardingStatus: 'ACTIVE', updatedAt: new Date() })
      .where(eq(organizations.id, organizationId));
  }
}

async function handleSetTemplate(
  db: ReturnType<typeof getDb>,
  organizationId: string,
  templateId: 'MODERN' | 'CLASSIC' | 'PREMIUM' | 'MINIMAL',
): Promise<void> {
  await db
    .update(organizationSettings)
    .set({ invoiceTemplateId: templateId, updatedAt: new Date() })
    .where(eq(organizationSettings.organizationId, organizationId));
}

async function handleCreateInvoice(
  db: ReturnType<typeof getDb>,
  organizationId: string,
  _userId: string,
  phone: string,
  context: ConversationContext,
  correlationId: string,
): Promise<BotReply[]> {
  const settings = await db.query.organizationSettings.findFirst({
    where: eq(organizationSettings.organizationId, organizationId),
  });

  const draft = buildInvoiceDraft({
    organizationId,
    customerName: context.draftCustomer ?? 'Client',
    customerPhone: phone,
    description: context.draftDescription ?? 'Prestation',
    amountCents: context.draftAmountCents ?? 0,
    currency: context.draftCurrency ?? settings?.defaultCurrency ?? 'USD',
    templateId: context.templateId ?? settings?.invoiceTemplateId ?? 'MODERN',
    nextSequence: settings?.nextInvoiceSequence ?? 1,
    year: settings?.invoiceYear ?? new Date().getFullYear(),
  });

  let customer = await db.query.customers.findFirst({
    where: and(
      eq(customers.organizationId, organizationId),
      eq(customers.name, draft.items[0] ? context.draftCustomer ?? 'Client' : 'Client'),
    ),
  });

  if (!customer) {
    const [created] = await db
      .insert(customers)
      .values({
        organizationId,
        name: context.draftCustomer ?? 'Client',
        phone,
      })
      .returning();
    customer = created!;
  }

  const [invoice] = await db
    .insert(invoices)
    .values({
      organizationId,
      customerId: customer.id,
      invoiceNumber: draft.invoiceNumber,
      status: 'SENT',
      currency: context.draftCurrency ?? 'USD',
      subtotalCents: draft.subtotalCents,
      taxAmountCents: draft.taxAmountCents,
      discountAmountCents: draft.discountAmountCents,
      totalAmountCents: draft.totalAmountCents,
      templateId: context.templateId ?? settings?.invoiceTemplateId ?? 'MODERN',
      publicToken: draft.publicToken,
      issuedAt: new Date(),
      correlationId,
    })
    .returning();

  for (const item of draft.items) {
    await db.insert(invoiceItems).values({
      invoiceId: invoice!.id,
      organizationId,
      ...item,
    });
  }

  const publicToken = createPublicToken();
  await db.insert(paymentLinks).values({
    organizationId,
    invoiceId: invoice!.id,
    publicToken,
    amountCents: draft.totalAmountCents,
    currency: context.draftCurrency ?? 'USD',
    status: 'active',
  });

  const pdfBuffer = await pdfService.generateSimplePdf([
    `Facture ${draft.invoiceNumber}`,
    `Client: ${context.draftCustomer}`,
    `Montant: ${(draft.totalAmountCents / 100).toFixed(2)} ${context.draftCurrency ?? 'USD'}`,
  ]);

  const storage = getStorageProvider();
  const pdfKey = buildStorageKey({
    organizationId,
    type: 'invoice-pdf',
    filename: `${draft.invoiceNumber}.pdf`,
  });

  await storage.upload({ key: pdfKey, body: pdfBuffer, mimeType: 'application/pdf' });

  await db.insert(invoiceDocuments).values({
    invoiceId: invoice!.id,
    organizationId,
    storageKey: pdfKey,
    mimeType: 'application/pdf',
    size: pdfBuffer.length,
  });

  await db.insert(jobs).values({
    type: 'generate_invoice_pdf',
    payload: { invoiceId: invoice!.id, organizationId, correlationId },
    idempotencyKey: createIdempotencyKey('pdf'),
    organizationId,
    correlationId,
  });

  if (settings) {
    await db
      .update(organizationSettings)
      .set({
        nextInvoiceSequence: (settings.nextInvoiceSequence ?? 1) + 1,
        updatedAt: new Date(),
      })
      .where(eq(organizationSettings.organizationId, organizationId));
  }

  const appUrl = process.env.APP_URL ?? 'http://localhost:3000';
  const payUrl = `${appUrl}/pay/${publicToken}`;

  return [
    {
      type: 'text',
      body: `Facture *${draft.invoiceNumber}* créée ✅\n\nMontant: ${(draft.totalAmountCents / 100).toFixed(2)} ${context.draftCurrency ?? 'USD'}\n\nLien de paiement:\n${payUrl}`,
    },
  ];
}

async function sendReply(
  wa: ReturnType<typeof getWhatsAppProvider>,
  phone: string,
  reply: BotReply,
): Promise<void> {
  if (reply.type === 'interactive' && reply.buttons) {
    await wa.sendInteractive({ to: phone, body: reply.body, buttons: reply.buttons });
  } else if (reply.type === 'document' && reply.documentUrl) {
    await wa.sendDocument({
      to: phone,
      documentUrl: reply.documentUrl,
      filename: reply.filename ?? 'document.pdf',
      caption: reply.body,
    });
  } else {
    await wa.sendText({ to: phone, body: reply.body });
  }
}

export { checksumBuffer };
