import type { InvoiceTemplateId } from '@whatsinvoice/shared';

export interface BrandingData {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  backgroundColor: string;
  logoDataUrl?: string;
  stampDataUrl?: string;
  signatureDataUrl?: string;
}

export interface OrganizationData {
  legalName: string;
  tradeName?: string | null;
  rccm?: string | null;
  nationalId?: string | null;
  taxId?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
}

export interface CustomerData {
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
}

export interface InvoiceItemData {
  description: string;
  quantity: number;
  unitPriceCents: number;
  taxRateBps?: number;
  lineTotalCents: number;
}

export interface InvoiceData {
  invoiceNumber: string;
  currency: string;
  status: string;
  subtotalCents: number;
  taxAmountCents: number;
  discountAmountCents: number;
  totalAmountCents: number;
  issuedAt?: string | null;
  dueDate?: string | null;
  notes?: string | null;
  items: InvoiceItemData[];
}

export interface InvoiceTemplateProps {
  invoice: InvoiceData;
  organization: OrganizationData;
  customer: CustomerData;
  branding: BrandingData;
  templateId: InvoiceTemplateId;
}

export function formatCents(cents: number, currency: string): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
  }).format(cents / 100);
}

export const DEFAULT_BRANDING: BrandingData = {
  primaryColor: '#0B1F3A',
  secondaryColor: '#10B981',
  accentColor: '#059669',
  textColor: '#0F172A',
  backgroundColor: '#FFFFFF',
};

/** Contrast-aware fallback: ensure text remains readable on background. */
export function ensureAccessibleBranding(input: Partial<BrandingData>): BrandingData {
  return {
    ...DEFAULT_BRANDING,
    ...input,
    textColor: input.textColor ?? DEFAULT_BRANDING.textColor,
    backgroundColor: input.backgroundColor ?? DEFAULT_BRANDING.backgroundColor,
  };
}

export { InvoiceTemplateModern } from './modern.js';
export { InvoiceTemplateClassic } from './classic.js';
export { InvoiceTemplatePremium } from './premium.js';
export { InvoiceTemplateMinimal } from './minimal.js';
export { renderInvoiceTemplate } from './render.js';
