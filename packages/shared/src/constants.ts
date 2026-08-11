export const CONVERSATION_STATES = [
  'NEW',
  'ONBOARDING',
  'WAITING_COMPANY_NAME',
  'WAITING_TRADE_NAME',
  'WAITING_RCCM',
  'WAITING_NATIONAL_ID',
  'WAITING_NIF',
  'WAITING_ADDRESS',
  'WAITING_CITY',
  'WAITING_COUNTRY',
  'WAITING_PHONE',
  'WAITING_EMAIL',
  'WAITING_WEBSITE',
  'WAITING_LOGO',
  'WAITING_STAMP',
  'WAITING_SIGNATURE',
  'WAITING_SUBSCRIPTION',
  'WAITING_TEMPLATE',
  'READY',
  'CREATING_INVOICE',
  'WAITING_CUSTOMER',
  'WAITING_DESCRIPTION',
  'WAITING_AMOUNT',
  'WAITING_CURRENCY',
  'WAITING_CONFIRMATION',
  'GENERATING_INVOICE',
  'SENDING_INVOICE',
  'WAITING_PAYMENT',
  'PAYMENT_RECEIVED',
  'ERROR',
] as const;

export type ConversationState = (typeof CONVERSATION_STATES)[number];

export const INVOICE_STATUSES = [
  'DRAFT',
  'PENDING',
  'SENT',
  'VIEWED',
  'PARTIALLY_PAID',
  'PAID',
  'OVERDUE',
  'CANCELLED',
] as const;

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const PAYMENT_STATUSES = [
  'PENDING',
  'PROCESSING',
  'SUCCESS',
  'FAILED',
  'CANCELLED',
  'EXPIRED',
  'REFUNDED',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const SUBSCRIPTION_STATUSES = [
  'PENDING',
  'ACTIVE',
  'PAST_DUE',
  'EXPIRED',
  'CANCELLED',
  'SUSPENDED',
] as const;

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const ASSET_TYPES = ['LOGO', 'STAMP', 'SIGNATURE', 'INVOICE_PDF', 'OTHER'] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

export const INVOICE_TEMPLATES = ['MODERN', 'CLASSIC', 'PREMIUM', 'MINIMAL'] as const;
export type InvoiceTemplateId = (typeof INVOICE_TEMPLATES)[number];

export const ROLES = ['SUPER_ADMIN', 'ADMIN', 'SUPPORT', 'ANALYST', 'READ_ONLY'] as const;
export type RoleName = (typeof ROLES)[number];

export const LOCATION_SOURCES = [
  'phone_country',
  'country_inferred',
  'user_shared_location',
  'GPS',
] as const;
export type LocationSource = (typeof LOCATION_SOURCES)[number];

export const AUDIT_ACTIONS = [
  'LOGIN',
  'LOGOUT',
  'CREATE_INVOICE',
  'DELETE_CONVERSATION',
  'DELETE_CLIENT',
  'CHANGE_TEMPLATE',
  'ACTIVATE_SUBSCRIPTION',
  'CANCEL_SUBSCRIPTION',
  'MANUAL_PAYMENT_ACTION',
  'ADMIN_IMPERSONATION',
  'EXPORT_DATA',
  'CHANGE_SETTINGS',
  'SOFT_DELETE',
  'HARD_DELETE',
  'RETRY_WEBHOOK',
  'SUSPEND_SUBSCRIPTION',
  'REACTIVATE_SUBSCRIPTION',
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];
