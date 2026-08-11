/** Invoice number format: INV-YYYY-NNNNNN (unique per organization). */
export function formatInvoiceNumber(year: number, sequence: number): string {
  if (sequence < 1 || sequence > 999999) {
    throw new Error('Invoice sequence out of range');
  }
  return `INV-${year}-${String(sequence).padStart(6, '0')}`;
}

export function parseInvoiceNumber(invoiceNumber: string): { year: number; sequence: number } {
  const match = /^INV-(\d{4})-(\d{6})$/.exec(invoiceNumber);
  if (!match) {
    throw new Error(`Invalid invoice number: ${invoiceNumber}`);
  }
  return {
    year: Number(match[1]),
    sequence: Number(match[2]),
  };
}

export function calculateInvoiceTotals(input: {
  items: Array<{ quantity: number; unitPriceCents: number; taxRateBps?: number }>;
  discountCents?: number;
}): {
  subtotalCents: number;
  taxCents: number;
  discountCents: number;
  totalCents: number;
} {
  let subtotalCents = 0;
  let taxCents = 0;

  for (const item of input.items) {
    const line = Math.round(item.quantity * item.unitPriceCents);
    subtotalCents += line;
    if (item.taxRateBps && item.taxRateBps > 0) {
      taxCents += Math.round((line * item.taxRateBps) / 10_000);
    }
  }

  const discountCents = Math.max(0, input.discountCents ?? 0);
  const totalCents = Math.max(0, subtotalCents + taxCents - discountCents);

  return { subtotalCents, taxCents, discountCents, totalCents };
}

export function formatMoney(cents: number, currency: string, locale = 'fr-FR'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

/** Parse amounts like "850 USD", "850", "850.50" into cents + optional currency. */
export function parseAmountInput(input: string): { amountCents: number; currency?: string } {
  const cleaned = input.trim().replace(/\s+/g, ' ');
  const match = /^([\d.,]+)\s*([A-Za-z]{3})?$/.exec(cleaned);
  if (!match) {
    throw new Error(`Invalid amount: ${input}`);
  }

  const numeric = (match[1] ?? '').replace(',', '.');
  const value = Number(numeric);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`Invalid amount: ${input}`);
  }

  return {
    amountCents: Math.round(value * 100),
    currency: match[2]?.toUpperCase(),
  };
}
