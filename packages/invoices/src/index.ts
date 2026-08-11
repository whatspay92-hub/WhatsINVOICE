import {
  calculateInvoiceTotals,
  createPublicToken,
  formatInvoiceNumber,
  InvoiceGenerationError,
  InvoiceTemplateId,
} from '@whatsinvoice/shared';

export interface CreateInvoiceDraftInput {
  organizationId: string;
  customerName: string;
  customerPhone?: string;
  description: string;
  amountCents: number;
  currency: string;
  templateId: InvoiceTemplateId;
  year?: number;
  nextSequence: number;
}

export interface InvoiceDraftResult {
  invoiceNumber: string;
  publicToken: string;
  subtotalCents: number;
  taxAmountCents: number;
  discountAmountCents: number;
  totalAmountCents: number;
  items: Array<{
    description: string;
    quantity: number;
    unitPriceCents: number;
    taxRateBps: number;
    lineTotalCents: number;
    position: number;
  }>;
}

export function buildInvoiceDraft(input: CreateInvoiceDraftInput): InvoiceDraftResult {
  if (input.amountCents <= 0) {
    throw new InvoiceGenerationError('Amount must be positive');
  }
  if (!input.customerName.trim()) {
    throw new InvoiceGenerationError('Customer name is required');
  }
  if (!input.description.trim()) {
    throw new InvoiceGenerationError('Description is required');
  }

  const totals = calculateInvoiceTotals({
    items: [
      {
        quantity: 1,
        unitPriceCents: input.amountCents,
        taxRateBps: 0,
      },
    ],
  });

  const year = input.year ?? new Date().getFullYear();
  const invoiceNumber = formatInvoiceNumber(year, input.nextSequence);

  return {
    invoiceNumber,
    publicToken: createPublicToken(),
    subtotalCents: totals.subtotalCents,
    taxAmountCents: totals.taxCents,
    discountAmountCents: totals.discountCents,
    totalAmountCents: totals.totalCents,
    items: [
      {
        description: input.description.trim(),
        quantity: 1,
        unitPriceCents: input.amountCents,
        taxRateBps: 0,
        lineTotalCents: input.amountCents,
        position: 0,
      },
    ],
  };
}

/**
 * Server-side PDF generation service.
 * Uses HTML rendering + optional playwright/puppeteer in worker.
 * For MVP, produces a well-structured HTML document that the worker converts to PDF.
 */
export class InvoicePdfService {
  buildHtmlDocument(params: {
    title: string;
    bodyHtml: string;
  }): string {
    return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(params.title)}</title>
  <style>
    @page { size: A4; margin: 0; }
    html, body { margin: 0; padding: 0; }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  </style>
</head>
<body>${params.bodyHtml}</body>
</html>`;
  }

  /**
   * Placeholder binary PDF generator for environments without a headless browser.
   * Produces a minimal valid PDF with text content so the pipeline is executable.
   * Worker should replace this with HTML→PDF via Playwright when available.
   */
  async generateSimplePdf(lines: string[]): Promise<Buffer> {
    const contentLines = lines.map((l, i) => `BT /F1 11 Tf 50 ${750 - i * 16} Td (${escapePdf(l)}) Tj ET`);
    const stream = contentLines.join('\n');
    const objects = [
      '1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj',
      '2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj',
      '3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources<< /Font<< /F1 5 0 R >> >> >>endobj',
      `4 0 obj<< /Length ${stream.length} >>stream\n${stream}\nendstream endobj`,
      '5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj',
    ];

    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [0];
    for (const obj of objects) {
      offsets.push(Buffer.byteLength(pdf, 'utf8'));
      pdf += obj + '\n';
    }
    const xrefPos = Buffer.byteLength(pdf, 'utf8');
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i < offsets.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
    return Buffer.from(pdf, 'utf8');
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapePdf(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

export * from './numbering.js';
export * from './branding.js';
