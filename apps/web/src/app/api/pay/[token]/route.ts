import { z } from 'zod';
import { eq } from 'drizzle-orm';
import {
  createIdempotencyKey,
  createRequestId,
  NotFoundError,
  toErrorResponse,
  ValidationError,
} from '@whatsinvoice/shared';
import { MockPaymentProvider } from '@whatsinvoice/payments';
import { jsonOk } from '@/lib/api';
import { getDb } from '@/lib/db';
import { getPaymentProvider } from '@/lib/providers';
import {
  paymentLinks,
  invoices,
  payments,
  paymentEvents,
  customers,
  organizations,
  invoiceItems,
  jobs,
} from '@whatsinvoice/db';

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    const { token } = await context.params;
    const db = getDb();

    const [link] = await db
      .select()
      .from(paymentLinks)
      .where(eq(paymentLinks.publicToken, token))
      .limit(1);

    if (!link) throw new NotFoundError('Payment link');

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, link.invoiceId))
      .limit(1);

    if (!invoice) throw new NotFoundError('Invoice');

    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, invoice.customerId))
      .limit(1);

    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, invoice.organizationId))
      .limit(1);

    const items = await db
      .select()
      .from(invoiceItems)
      .where(eq(invoiceItems.invoiceId, invoice.id))
      .limit(1);

    return jsonOk(
      {
        invoiceNumber: invoice.invoiceNumber,
        organizationName: org?.legalName ?? org?.tradeName ?? 'Entreprise',
        customerName: customer?.name ?? 'Client',
        amountCents: link.amountCents,
        currency: link.currency,
        status: invoice.status,
        description: items[0]?.description,
      },
      { requestId },
    );
  } catch (error) {
    const { statusCode, body } = toErrorResponse(error, requestId);
    return Response.json({ ok: false, ...body }, { status: statusCode });
  }
}

const paySchema = z.object({
  method: z.enum(['mobile_money', 'card', 'other']).default('mobile_money'),
  phone: z.string().optional(),
});

export async function POST(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    const { token } = await context.params;
    const body: unknown = await request.json().catch(() => ({}));
    const parsed = paySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError('Invalid payment request', parsed.error.flatten());
    }

    const db = getDb();
    const [link] = await db
      .select()
      .from(paymentLinks)
      .where(eq(paymentLinks.publicToken, token))
      .limit(1);

    if (!link || link.status !== 'active') throw new NotFoundError('Payment link');

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, link.invoiceId))
      .limit(1);

    if (!invoice) throw new NotFoundError('Invoice');
    if (invoice.status === 'PAID') {
      return jsonOk({ status: 'already_paid' }, { requestId });
    }

    const paymentProvider = getPaymentProvider();
    const idempotencyKey = createIdempotencyKey('pay');

    const result = await paymentProvider.createPayment({
      amountCents: link.amountCents,
      currency: link.currency,
      phone: parsed.data.phone,
      method: parsed.data.method,
      idempotencyKey,
      description: `Facture ${invoice.invoiceNumber}`,
      metadata: { invoiceId: invoice.id, paymentLinkId: link.id },
    });

    const [payment] = await db
      .insert(payments)
      .values({
        organizationId: link.organizationId,
        invoiceId: invoice.id,
        paymentLinkId: link.id,
        provider: 'mock',
        providerPaymentId: result.providerPaymentId,
        idempotencyKey,
        amountCents: link.amountCents,
        currency: link.currency,
        status: result.status,
        method: parsed.data.method,
        phone: parsed.data.phone,
      })
      .returning();

    if (paymentProvider instanceof MockPaymentProvider) {
      await paymentProvider.simulateSuccess(result.providerPaymentId);
    }

    const finalStatus = 'SUCCESS' as const;

    await db
      .update(payments)
      .set({ status: finalStatus, paidAt: new Date(), updatedAt: new Date() })
      .where(eq(payments.id, payment!.id));

    await db.insert(paymentEvents).values({
      paymentId: payment!.id,
      organizationId: link.organizationId,
      eventType: 'payment.success',
      fromStatus: result.status,
      toStatus: finalStatus,
    });

    await db
      .update(invoices)
      .set({ status: 'PAID', paidAt: new Date(), updatedAt: new Date() })
      .where(eq(invoices.id, invoice.id));

    await db.insert(jobs).values({
      type: 'whatsapp_payment_notification',
      payload: {
        invoiceId: invoice.id,
        organizationId: link.organizationId,
        paymentId: payment!.id,
      },
      idempotencyKey: createIdempotencyKey('wa_notify'),
      organizationId: link.organizationId,
    });

    return jsonOk({ status: finalStatus, paymentId: payment!.id }, { requestId });
  } catch (error) {
    const { statusCode, body } = toErrorResponse(error, requestId);
    return Response.json({ ok: false, ...body }, { status: statusCode });
  }
}
