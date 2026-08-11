import { describe, expect, it } from 'vitest';
import { normalizePhone, inferCountryFromPhone } from './phone.js';
import { calculateInvoiceTotals, formatInvoiceNumber, parseAmountInput } from './money.js';
import { sanitizeForLogs } from './sanitize.js';

describe('normalizePhone', () => {
  it('normalizes DRC local numbers', () => {
    expect(normalizePhone('0812345678')).toBe('+243812345678');
  });

  it('keeps E.164', () => {
    expect(normalizePhone('+243812345678')).toBe('+243812345678');
  });

  it('handles 00 prefix', () => {
    expect(normalizePhone('00243812345678')).toBe('+243812345678');
  });
});

describe('inferCountryFromPhone', () => {
  it('infers CD from +243', () => {
    expect(inferCountryFromPhone('+243812345678')).toBe('CD');
  });
});

describe('invoice calculations', () => {
  it('computes totals with tax and discount', () => {
    const result = calculateInvoiceTotals({
      items: [
        { quantity: 2, unitPriceCents: 10000, taxRateBps: 1600 },
        { quantity: 1, unitPriceCents: 5000 },
      ],
      discountCents: 1000,
    });
    expect(result.subtotalCents).toBe(25000);
    expect(result.taxCents).toBe(3200);
    expect(result.totalCents).toBe(27200);
  });

  it('formats invoice numbers', () => {
    expect(formatInvoiceNumber(2026, 1)).toBe('INV-2026-000001');
  });

  it('parses amount input', () => {
    expect(parseAmountInput('850 USD')).toEqual({ amountCents: 85000, currency: 'USD' });
  });
});

describe('sanitizeForLogs', () => {
  it('redacts sensitive keys', () => {
    const result = sanitizeForLogs({
      phone: '+243812345678',
      apiKey: 'secret-value',
      nested: { pin: '1234', ok: true },
    }) as Record<string, unknown>;

    expect(result.apiKey).toBe('[REDACTED]');
    expect((result.nested as Record<string, unknown>).pin).toBe('[REDACTED]');
    expect((result.nested as Record<string, unknown>).ok).toBe(true);
  });
});
