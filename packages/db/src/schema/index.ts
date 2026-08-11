import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  bigint,
  jsonb,
  index,
  uniqueIndex,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
};

export const softDelete = {
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
};

// ─── Enums ───────────────────────────────────────────────

export const subscriptionStatusEnum = pgEnum('subscription_status', [
  'PENDING',
  'ACTIVE',
  'PAST_DUE',
  'EXPIRED',
  'CANCELLED',
  'SUSPENDED',
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'PENDING',
  'PROCESSING',
  'SUCCESS',
  'FAILED',
  'CANCELLED',
  'EXPIRED',
  'REFUNDED',
]);

export const invoiceStatusEnum = pgEnum('invoice_status', [
  'DRAFT',
  'PENDING',
  'SENT',
  'VIEWED',
  'PARTIALLY_PAID',
  'PAID',
  'OVERDUE',
  'CANCELLED',
]);

export const assetTypeEnum = pgEnum('asset_type', [
  'LOGO',
  'STAMP',
  'SIGNATURE',
  'INVOICE_PDF',
  'OTHER',
]);

export const invoiceTemplateEnum = pgEnum('invoice_template', [
  'MODERN',
  'CLASSIC',
  'PREMIUM',
  'MINIMAL',
]);

export const conversationStatusEnum = pgEnum('conversation_status', [
  'active',
  'closed',
  'error',
  'onboarding',
  'invoice',
  'payment',
]);

export const logLevelEnum = pgEnum('log_level', ['DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL']);

export const locationSourceEnum = pgEnum('location_source', [
  'phone_country',
  'country_inferred',
  'user_shared_location',
  'GPS',
]);

export const actorTypeEnum = pgEnum('actor_type', ['admin', 'user', 'system', 'webhook']);

export const webhookStatusEnum = pgEnum('webhook_status', [
  'received',
  'processing',
  'processed',
  'failed',
  'resolved',
]);

export const jobStatusEnum = pgEnum('job_status', [
  'pending',
  'processing',
  'completed',
  'failed',
  'cancelled',
]);

// ─── Auth / RBAC ─────────────────────────────────────────

export const roles = pgTable('roles', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique(),
  description: text('description'),
  ...timestamps,
});

export const permissions = pgTable('permissions', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique(),
  description: text('description'),
  ...timestamps,
});

export const rolePermissions = pgTable(
  'role_permissions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    roleId: uuid('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    permissionId: uuid('permission_id')
      .notNull()
      .references(() => permissions.id, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (t) => [uniqueIndex('role_permissions_unique').on(t.roleId, t.permissionId)],
);

export const adminUsers = pgTable(
  'admin_users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    name: text('name').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    twoFactorSecret: text('two_factor_secret'),
    twoFactorEnabled: boolean('two_factor_enabled').notNull().default(false),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    ...timestamps,
    ...softDelete,
  },
  (t) => [uniqueIndex('admin_users_email_uidx').on(t.email)],
);

export const userRoles = pgTable(
  'user_roles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    adminUserId: uuid('admin_user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    roleId: uuid('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (t) => [uniqueIndex('user_roles_unique').on(t.adminUserId, t.roleId)],
);

export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    adminUserId: uuid('admin_user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    ip: text('ip'),
    userAgent: text('user_agent'),
    impersonatingOrganizationId: uuid('impersonating_organization_id'),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('admin_sessions_token_uidx').on(t.tokenHash),
    index('admin_sessions_user_idx').on(t.adminUserId),
  ],
);

// ─── Users (WhatsApp entrepreneurs) ──────────────────────

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    phone: text('phone').notNull(),
    displayName: text('display_name'),
    email: text('email'),
    firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    ...timestamps,
    ...softDelete,
  },
  (t) => [uniqueIndex('users_phone_uidx').on(t.phone), index('users_created_idx').on(t.createdAt)],
);

// ─── Organizations ───────────────────────────────────────

export const organizations = pgTable(
  'organizations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerUserId: uuid('owner_user_id').references(() => users.id),
    legalName: text('legal_name'),
    tradeName: text('trade_name'),
    rccm: text('rccm'),
    nationalId: text('national_id'),
    taxId: text('tax_id'),
    address: text('address'),
    city: text('city'),
    country: text('country'),
    phone: text('phone'),
    email: text('email'),
    website: text('website'),
    onboardingStatus: text('onboarding_status').notNull().default('NEW'),
    isActive: boolean('is_active').notNull().default(false),
    ...timestamps,
    ...softDelete,
  },
  (t) => [
    index('organizations_owner_idx').on(t.ownerUserId),
    index('organizations_status_idx').on(t.onboardingStatus),
    index('organizations_created_idx').on(t.createdAt),
  ],
);

export const organizationSettings = pgTable(
  'organization_settings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    invoiceTemplateId: invoiceTemplateEnum('invoice_template_id').notNull().default('MODERN'),
    defaultCurrency: text('default_currency').notNull().default('USD'),
    invoicePrefix: text('invoice_prefix').notNull().default('INV'),
    nextInvoiceSequence: integer('next_invoice_sequence').notNull().default(1),
    invoiceYear: integer('invoice_year').notNull().default(new Date().getFullYear()),
    locale: text('locale').notNull().default('fr-FR'),
    timezone: text('timezone').notNull().default('Africa/Kinshasa'),
    ...timestamps,
  },
  (t) => [uniqueIndex('org_settings_org_uidx').on(t.organizationId)],
);

export const organizationBranding = pgTable(
  'organization_branding',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    primaryColor: text('primary_color').notNull().default('#0B1F3A'),
    secondaryColor: text('secondary_color').notNull().default('#10B981'),
    accentColor: text('accent_color').notNull().default('#059669'),
    textColor: text('text_color').notNull().default('#0F172A'),
    backgroundColor: text('background_color').notNull().default('#FFFFFF'),
    logoAssetId: uuid('logo_asset_id'),
    stampAssetId: uuid('stamp_asset_id'),
    signatureAssetId: uuid('signature_asset_id'),
    ...timestamps,
  },
  (t) => [uniqueIndex('org_branding_org_uidx').on(t.organizationId)],
);

export const invoiceSequences = pgTable(
  'invoice_sequences',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    year: integer('year').notNull(),
    lastSequence: integer('last_sequence').notNull().default(0),
    ...timestamps,
  },
  (t) => [uniqueIndex('invoice_sequences_org_year_uidx').on(t.organizationId, t.year)],
);

// ─── WhatsApp ────────────────────────────────────────────

export const whatsappAccounts = pgTable('whatsapp_accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').references(() => organizations.id),
  phone: text('phone').notNull(),
  provider: text('provider').notNull().default('mock'),
  externalAccountId: text('external_account_id'),
  isActive: boolean('is_active').notNull().default(true),
  ...timestamps,
});

export const whatsappContacts = pgTable(
  'whatsapp_contacts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    phone: text('phone').notNull(),
    displayName: text('display_name'),
    userId: uuid('user_id').references(() => users.id),
    organizationId: uuid('organization_id').references(() => organizations.id),
    profilePictureUrl: text('profile_picture_url'),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('whatsapp_contacts_phone_uidx').on(t.phone),
    index('whatsapp_contacts_org_idx').on(t.organizationId),
  ],
);

export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id),
    contactId: uuid('contact_id')
      .notNull()
      .references(() => whatsappContacts.id),
    userId: uuid('user_id').references(() => users.id),
    phone: text('phone').notNull(),
    state: text('state').notNull().default('NEW'),
    status: conversationStatusEnum('status').notNull().default('onboarding'),
    context: jsonb('context').$type<Record<string, unknown>>().notNull().default({}),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }),
    deletedBy: uuid('deleted_by'),
    ...timestamps,
    ...softDelete,
  },
  (t) => [
    index('conversations_org_idx').on(t.organizationId),
    index('conversations_phone_idx').on(t.phone),
    index('conversations_status_idx').on(t.status),
    index('conversations_state_idx').on(t.state),
    index('conversations_last_msg_idx').on(t.lastMessageAt),
  ],
);

export const conversationMessages = pgTable(
  'conversation_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id').references(() => organizations.id),
    direction: text('direction').notNull(), // inbound | outbound
    messageType: text('message_type').notNull().default('text'),
    body: text('body'),
    mediaUrl: text('media_url'),
    externalMessageId: text('external_message_id'),
    externalChatId: text('external_chat_id'),
    payloadSanitized: jsonb('payload_sanitized').$type<Record<string, unknown>>(),
    status: text('status').notNull().default('received'),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [
    index('conv_messages_conversation_idx').on(t.conversationId),
    uniqueIndex('conv_messages_external_uidx').on(t.externalMessageId),
    index('conv_messages_org_idx').on(t.organizationId),
  ],
);

export const conversationEvents = pgTable(
  'conversation_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id').references(() => organizations.id),
    eventType: text('event_type').notNull(),
    fromState: text('from_state'),
    toState: text('to_state'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (t) => [index('conv_events_conversation_idx').on(t.conversationId)],
);

// ─── Customers ───────────────────────────────────────────

export const customers = pgTable(
  'customers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    phone: text('phone'),
    email: text('email'),
    address: text('address'),
    city: text('city'),
    country: text('country'),
    notes: text('notes'),
    ...timestamps,
    ...softDelete,
  },
  (t) => [
    index('customers_org_idx').on(t.organizationId),
    index('customers_phone_idx').on(t.phone),
    uniqueIndex('customers_org_phone_uidx').on(t.organizationId, t.phone),
  ],
);

// ─── Storage / Assets ────────────────────────────────────

export const storageObjects = pgTable(
  'storage_objects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id),
    bucket: text('bucket').notNull(),
    key: text('key').notNull(),
    mimeType: text('mime_type').notNull(),
    size: bigint('size', { mode: 'number' }).notNull(),
    checksum: text('checksum').notNull(),
    etag: text('etag'),
    ...timestamps,
    ...softDelete,
  },
  (t) => [
    uniqueIndex('storage_objects_bucket_key_uidx').on(t.bucket, t.key),
    index('storage_objects_org_idx').on(t.organizationId),
  ],
);

export const assets = pgTable(
  'assets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    type: assetTypeEnum('type').notNull(),
    storageKey: text('storage_key').notNull(),
    storageObjectId: uuid('storage_object_id').references(() => storageObjects.id),
    mimeType: text('mime_type').notNull(),
    size: bigint('size', { mode: 'number' }).notNull(),
    checksum: text('checksum').notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}),
    ...timestamps,
    ...softDelete,
  },
  (t) => [
    index('assets_org_idx').on(t.organizationId),
    index('assets_type_idx').on(t.type),
  ],
);

// ─── Invoices ────────────────────────────────────────────

export const invoiceTemplates = pgTable('invoice_templates', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: invoiceTemplateEnum('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  ...timestamps,
});

export const invoices = pgTable(
  'invoices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id),
    invoiceNumber: text('invoice_number').notNull(),
    status: invoiceStatusEnum('status').notNull().default('DRAFT'),
    currency: text('currency').notNull().default('USD'),
    subtotalCents: integer('subtotal_cents').notNull().default(0),
    taxAmountCents: integer('tax_amount_cents').notNull().default(0),
    discountAmountCents: integer('discount_amount_cents').notNull().default(0),
    totalAmountCents: integer('total_amount_cents').notNull().default(0),
    dueDate: timestamp('due_date', { withTimezone: true }),
    notes: text('notes'),
    templateId: invoiceTemplateEnum('template_id').notNull().default('MODERN'),
    issuedAt: timestamp('issued_at', { withTimezone: true }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    publicToken: text('public_token').notNull(),
    correlationId: text('correlation_id'),
    ...timestamps,
    ...softDelete,
  },
  (t) => [
    uniqueIndex('invoices_org_number_uidx').on(t.organizationId, t.invoiceNumber),
    uniqueIndex('invoices_public_token_uidx').on(t.publicToken),
    index('invoices_org_idx').on(t.organizationId),
    index('invoices_status_idx').on(t.status),
    index('invoices_created_idx').on(t.createdAt),
  ],
);

export const invoiceItems = pgTable(
  'invoice_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    invoiceId: uuid('invoice_id')
      .notNull()
      .references(() => invoices.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    description: text('description').notNull(),
    quantity: integer('quantity').notNull().default(1),
    unitPriceCents: integer('unit_price_cents').notNull(),
    taxRateBps: integer('tax_rate_bps').notNull().default(0),
    lineTotalCents: integer('line_total_cents').notNull(),
    position: integer('position').notNull().default(0),
    ...timestamps,
  },
  (t) => [
    index('invoice_items_invoice_idx').on(t.invoiceId),
    index('invoice_items_org_idx').on(t.organizationId),
  ],
);

export const invoiceDocuments = pgTable(
  'invoice_documents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    invoiceId: uuid('invoice_id')
      .notNull()
      .references(() => invoices.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    assetId: uuid('asset_id').references(() => assets.id),
    storageKey: text('storage_key').notNull(),
    mimeType: text('mime_type').notNull().default('application/pdf'),
    size: bigint('size', { mode: 'number' }),
    ...timestamps,
  },
  (t) => [index('invoice_documents_invoice_idx').on(t.invoiceId)],
);

// ─── Payments ────────────────────────────────────────────

export const paymentLinks = pgTable(
  'payment_links',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    invoiceId: uuid('invoice_id')
      .notNull()
      .references(() => invoices.id),
    publicToken: text('public_token').notNull(),
    amountCents: integer('amount_cents').notNull(),
    currency: text('currency').notNull(),
    status: text('status').notNull().default('active'),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('payment_links_token_uidx').on(t.publicToken),
    index('payment_links_invoice_idx').on(t.invoiceId),
  ],
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    invoiceId: uuid('invoice_id').references(() => invoices.id),
    subscriptionId: uuid('subscription_id'),
    paymentLinkId: uuid('payment_link_id').references(() => paymentLinks.id),
    provider: text('provider').notNull().default('mock'),
    providerPaymentId: text('provider_payment_id'),
    idempotencyKey: text('idempotency_key').notNull(),
    amountCents: integer('amount_cents').notNull(),
    currency: text('currency').notNull(),
    status: paymentStatusEnum('status').notNull().default('PENDING'),
    method: text('method'),
    phone: text('phone'),
    failureReason: text('failure_reason'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    correlationId: text('correlation_id'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('payments_idempotency_uidx').on(t.idempotencyKey),
    index('payments_org_idx').on(t.organizationId),
    index('payments_status_idx').on(t.status),
    index('payments_invoice_idx').on(t.invoiceId),
    index('payments_provider_id_idx').on(t.providerPaymentId),
  ],
);

export const paymentEvents = pgTable(
  'payment_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payments.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id').references(() => organizations.id),
    eventType: text('event_type').notNull(),
    fromStatus: text('from_status'),
    toStatus: text('to_status'),
    providerEventId: text('provider_event_id'),
    payloadSanitized: jsonb('payload_sanitized').$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (t) => [
    index('payment_events_payment_idx').on(t.paymentId),
    uniqueIndex('payment_events_provider_uidx').on(t.providerEventId),
  ],
);

// ─── Subscriptions ───────────────────────────────────────

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    planCode: text('plan_code').notNull().default('monthly_basic'),
    amountCents: integer('amount_cents').notNull(),
    currency: text('currency').notNull().default('USD'),
    status: subscriptionStatusEnum('status').notNull().default('PENDING'),
    startedAt: timestamp('started_at', { withTimezone: true }),
    nextBillingAt: timestamp('next_billing_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    failedAttempts: integer('failed_attempts').notNull().default(0),
    lastPaymentId: uuid('last_payment_id'),
    ...timestamps,
  },
  (t) => [
    index('subscriptions_org_idx').on(t.organizationId),
    index('subscriptions_status_idx').on(t.status),
  ],
);

export const subscriptionEvents = pgTable(
  'subscription_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    subscriptionId: uuid('subscription_id')
      .notNull()
      .references(() => subscriptions.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id').references(() => organizations.id),
    eventType: text('event_type').notNull(),
    fromStatus: text('from_status'),
    toStatus: text('to_status'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (t) => [index('subscription_events_sub_idx').on(t.subscriptionId)],
);

// ─── Webhooks / Jobs / Logs ──────────────────────────────

export const webhookEvents = pgTable(
  'webhook_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: text('event_id').notNull(),
    provider: text('provider').notNull(),
    eventType: text('event_type').notNull(),
    status: webhookStatusEnum('status').notNull().default('received'),
    attempts: integer('attempts').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull().default(5),
    payloadSanitized: jsonb('payload_sanitized').$type<Record<string, unknown>>(),
    lastError: text('last_error'),
    nextRetryAt: timestamp('next_retry_at', { withTimezone: true }),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('webhook_events_provider_event_uidx').on(t.provider, t.eventId),
    index('webhook_events_status_idx').on(t.status),
    index('webhook_events_created_idx').on(t.createdAt),
  ],
);

export const jobs = pgTable(
  'jobs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    type: text('type').notNull(),
    status: jobStatusEnum('status').notNull().default('pending'),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
    idempotencyKey: text('idempotency_key'),
    attempts: integer('attempts').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull().default(5),
    lastError: text('last_error'),
    nextRetryAt: timestamp('next_retry_at', { withTimezone: true }),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    organizationId: uuid('organization_id'),
    correlationId: text('correlation_id'),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('jobs_idempotency_uidx').on(t.idempotencyKey),
    index('jobs_status_idx').on(t.status),
    index('jobs_next_retry_idx').on(t.nextRetryAt),
    index('jobs_type_idx').on(t.type),
  ],
);

export const systemLogs = pgTable(
  'system_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    level: logLevelEnum('level').notNull(),
    service: text('service').notNull(),
    event: text('event'),
    message: text('message').notNull(),
    requestId: text('request_id'),
    correlationId: text('correlation_id'),
    organizationId: uuid('organization_id'),
    userId: uuid('user_id'),
    durationMs: integer('duration_ms'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    stack: text('stack'),
    ...timestamps,
  },
  (t) => [
    index('system_logs_created_idx').on(t.createdAt),
    index('system_logs_level_idx').on(t.level),
    index('system_logs_service_idx').on(t.service),
    index('system_logs_request_idx').on(t.requestId),
    index('system_logs_org_idx').on(t.organizationId),
  ],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    actorType: actorTypeEnum('actor_type').notNull(),
    actorId: text('actor_id'),
    organizationId: uuid('organization_id'),
    action: text('action').notNull(),
    resourceType: text('resource_type'),
    resourceId: text('resource_id'),
    ip: text('ip'),
    userAgent: text('user_agent'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (t) => [
    index('audit_logs_created_idx').on(t.createdAt),
    index('audit_logs_org_idx').on(t.organizationId),
    index('audit_logs_action_idx').on(t.action),
    index('audit_logs_actor_idx').on(t.actorId),
  ],
);

// ─── Locations / Notifications / API keys / Features ─────

export const locations = pgTable(
  'locations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id),
    userId: uuid('user_id').references(() => users.id),
    customerId: uuid('customer_id').references(() => customers.id),
    country: text('country'),
    countryCode: text('country_code'),
    latitude: text('latitude'),
    longitude: text('longitude'),
    source: locationSourceEnum('source').notNull(),
    accuracy: text('accuracy'),
    consent: boolean('consent').notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index('locations_org_idx').on(t.organizationId),
    index('locations_country_idx').on(t.countryCode),
  ],
);

export const locationEvents = pgTable('location_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  locationId: uuid('location_id')
    .notNull()
    .references(() => locations.id, { onDelete: 'cascade' }),
  eventType: text('event_type').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(),
  ...timestamps,
});

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id),
    adminUserId: uuid('admin_user_id').references(() => adminUsers.id),
    type: text('type').notNull(),
    title: text('title').notNull(),
    body: text('body'),
    isRead: boolean('is_read').notNull().default(false),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (t) => [index('notifications_admin_idx').on(t.adminUserId)],
);

export const apiKeys = pgTable(
  'api_keys',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id),
    name: text('name').notNull(),
    keyHash: text('key_hash').notNull(),
    prefix: text('prefix').notNull(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex('api_keys_hash_uidx').on(t.keyHash)],
);

export const featureFlags = pgTable(
  'feature_flags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    key: text('key').notNull(),
    enabled: boolean('enabled').notNull().default(false),
    description: text('description'),
    organizationId: uuid('organization_id').references(() => organizations.id),
    ...timestamps,
  },
  (t) => [uniqueIndex('feature_flags_key_org_uidx').on(t.key, t.organizationId)],
);

// ─── Relations (subset for Drizzle query API) ────────────

export const organizationsRelations = relations(organizations, ({ one, many }) => ({
  settings: one(organizationSettings),
  branding: one(organizationBranding),
  customers: many(customers),
  invoices: many(invoices),
  subscriptions: many(subscriptions),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [invoices.organizationId],
    references: [organizations.id],
  }),
  customer: one(customers, {
    fields: [invoices.customerId],
    references: [customers.id],
  }),
  items: many(invoiceItems),
  documents: many(invoiceDocuments),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  contact: one(whatsappContacts, {
    fields: [conversations.contactId],
    references: [whatsappContacts.id],
  }),
  organization: one(organizations, {
    fields: [conversations.organizationId],
    references: [organizations.id],
  }),
  messages: many(conversationMessages),
  events: many(conversationEvents),
}));
