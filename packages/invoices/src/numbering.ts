import { formatInvoiceNumber } from '@whatsinvoice/shared';

/**
 * Atomically allocate the next invoice number for an organization/year.
 * The actual DB transaction must lock the invoice_sequences row.
 */
export function nextInvoiceNumberFromSequence(year: number, lastSequence: number): {
  invoiceNumber: string;
  nextSequence: number;
} {
  const nextSequence = lastSequence + 1;
  return {
    invoiceNumber: formatInvoiceNumber(year, nextSequence),
    nextSequence,
  };
}
