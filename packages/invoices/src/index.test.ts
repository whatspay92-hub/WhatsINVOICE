import { describe, expect, it } from 'vitest';
import { buildInvoiceDraft, InvoicePdfService } from './index.js';
import { nextInvoiceNumberFromSequence } from './numbering.js';
import { contrastRatio, ensureContrast } from './branding.js';

describe('invoice numbering', () => {
  it('increments sequence', () => {
    expect(nextInvoiceNumberFromSequence(2026, 0)).toEqual({
      invoiceNumber: 'INV-2026-000001',
      nextSequence: 1,
    });
  });
});

describe('buildInvoiceDraft', () => {
  it('builds a valid draft', () => {
    const draft = buildInvoiceDraft({
      organizationId: 'org',
      customerName: 'AFRIK Solutions',
      description: 'Développement site web',
      amountCents: 85000,
      currency: 'USD',
      templateId: 'MODERN',
      nextSequence: 1,
      year: 2026,
    });
    expect(draft.invoiceNumber).toBe('INV-2026-000001');
    expect(draft.totalAmountCents).toBe(85000);
    expect(draft.publicToken.length).toBeGreaterThan(10);
  });
});

describe('InvoicePdfService', () => {
  it('generates a PDF buffer', async () => {
    const svc = new InvoicePdfService();
    const buf = await svc.generateSimplePdf(['WhatsInvoice', 'INV-2026-000001', '850.00 USD']);
    expect(buf.subarray(0, 5).toString()).toBe('%PDF-');
  });
});

describe('branding contrast', () => {
  it('fixes low contrast', () => {
    const fixed = ensureContrast({
      primaryColor: '#0B1F3A',
      secondaryColor: '#10B981',
      accentColor: '#059669',
      textColor: '#FFFFFF',
      backgroundColor: '#FFFFFF',
    });
    expect(contrastRatio(fixed.textColor, fixed.backgroundColor)).toBeGreaterThanOrEqual(4.5);
  });
});
