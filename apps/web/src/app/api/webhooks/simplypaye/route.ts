import { eq, and } from 'drizzle-orm';
import {
  createIdempotencyKey,
  createRequestId,
  toErrorResponse,
  WebhookError,
  sanitizeForLogs,
} from '@whatsinvoice/shared';
import { canTransitionPayment } from '@whatsinvoice/payments';
import { jsonOk } from '@/lib/api';
import { getDb } from '@/lib/db';
import { getPaymentProvider } from '@/lib/providers';
import {
  webhookEvents,
  payments,
  paymentEvents,
  invoices,
  subscriptions,
  subscriptionEvents,
  jobs,
} from '@whatsinvoice/db';
import { logger } from '@whatsinvoice/logger';

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const rawBody = await request.text();
    const headers: Record<string, string | undefined> = {};
    request.headers.forEach((value, key) => {
      headers[key] = value;
    });

    const paymentProvider = getPaymentProvider();
    const verification = await paymentProvider.verifyWebhook(headers, rawBody);

    if (!verification.valid) {
      throw new WebhookError('Webhook signature verification failed');
    }

    const db = getDb();

    const existing = await db.query.webhookEvents.findFirst({
      where: and(
        eq(webhookEvents.provider, 'simplypaye'),
        eq(webhookEvents.eventId, verification.eventId),
      ),
    });

    if (existing?.status === 'processed') {
      return jsonOk({ duplicate: true }, { requestId });
    }

    if (!existing) {
      await db.insert(webhookEvents).values({
        eventId: verification.eventId,
        provider: 'simplypaye',
        eventType: verification.eventType,
        status: 'processing',
        payloadSanitized: sanitizeForLogs(verification.payload) as Record<string, unknown>,
      });
    }

    if (verification.providerPaymentId && verification.status) {
      const [payment] = await db
        .select()
        .from(payments)
        .where(eq(payments.providerPaymentId, verification.providerPaymentId))
        .limit(1);

      if (payment) {
        const newStatus = verification.status;
        if (canTransitionPayment(payment.status, newStatus)) {
          await db
            .update(payments)
            .set({
              status: newStatus,
              paidAt: newStatus === 'SUCCESS' ? new Date() : payment.paidAt,
              updatedAt: new Date(),
            })
            .where(eq(payments.id, payment.id));

          await db.insert(paymentEvents).values({
            paymentId: payment.id,
            organizationId: payment.organizationId,
            eventType: verification.eventType,
            fromStatus: payment.status,
            toStatus: newStatus,
            providerEventId: verification.eventId,
            payloadSanitized: sanitizeForLogs(verification.payload) as Record<string, unknown>,
          });

          if (newStatus === 'SUCCESS' && payment.invoiceId) {
            await db
              .update(invoices)
              .set({ status: 'PAID', paidAt: new Date(), updatedAt: new Date() })
              .where(eq(invoices.id, payment.invoiceId));
          }

          if (newStatus === 'SUCCESS' && payment.subscriptionId) {
            const intervalDays = Number(process.env.SUBSCRIPTION_INTERVAL_DAYS ?? 30);
            await db
              .update(subscriptions)
              .set({
                status: 'ACTIVE',
                startedAt: new Date(),
                nextBillingAt: new Date(Date.now() + intervalDays * 24 * 60 * 60 * 1000),
                lastPaymentId: payment.id,
                updatedAt: new Date(),
              })
              .where(eq(subscriptions.id, payment.subscriptionId));

            await db.insert(subscriptionEvents).values({
              subscriptionId: payment.subscriptionId,
              organizationId: payment.organizationId,
              eventType: 'subscription.activated',
              fromStatus: 'PENDING',
              toStatus: 'ACTIVE',
            });
          }

          await db.insert(jobs).values({
            type: 'whatsapp_payment_notification',
            payload: {
              paymentId: payment.id,
              organizationId: payment.organizationId,
              invoiceId: payment.invoiceId,
              subscriptionId: payment.subscriptionId,
            },
            idempotencyKey: createIdempotencyKey('wa_wh'),
            organizationId: payment.organizationId,
          });
        }
      }
    }

    await db
      .update(webhookEvents)
      .set({ status: 'processed', processedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(webhookEvents.provider, 'simplypaye'),
          eq(webhookEvents.eventId, verification.eventId),
        ),
      );

    logger.info('SimplyPaye webhook processed', {
      requestId,
      service: 'WEBHOOK',
      event: 'simplypaye.payment',
    });

    return jsonOk({ processed: true }, { requestId });
  } catch (error) {
    const { statusCode, body } = toErrorResponse(error, requestId);
    return Response.json({ ok: false, ...body }, { status: statusCode });
  }
}
