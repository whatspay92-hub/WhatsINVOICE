import { z } from 'zod';
import { eq } from 'drizzle-orm';
import {
  createRequestId,
  sanitizeForLogs,
  timingSafeEqualString,
  toErrorResponse,
  WebhookError,
} from '@whatsinvoice/shared';
import { jsonOk } from '@/lib/api';
import { processInboundMessage } from '@/lib/bot-engine';
import { getDb } from '@/lib/db';
import { webhookEvents } from '@whatsinvoice/db';
import { logger } from '@whatsinvoice/logger';

const gowaSchema = z.object({
  eventId: z.string(),
  phone: z.string(),
  text: z.string().optional(),
  messageId: z.string().optional(),
  buttonId: z.string().optional(),
});

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const secret = process.env.GOWA_WEBHOOK_SECRET;
    if (secret) {
      const headerSecret = request.headers.get('x-gowa-webhook-secret') ?? '';
      if (!timingSafeEqualString(headerSecret, secret)) {
        throw new WebhookError('Invalid webhook secret');
      }
    }

    const rawBody = await request.text();
    const payload: unknown = JSON.parse(rawBody);
    const parsed = gowaSchema.safeParse(payload);
    if (!parsed.success) {
      throw new WebhookError('Invalid GOWA payload', parsed.error.flatten());
    }

    const db = getDb();

    const existing = await db.query.webhookEvents.findFirst({
      where: eq(webhookEvents.eventId, parsed.data.eventId),
    });

    if (existing?.status === 'processed') {
      return jsonOk({ duplicate: true, eventId: parsed.data.eventId }, { requestId });
    }

    if (!existing) {
      await db.insert(webhookEvents).values({
        eventId: parsed.data.eventId,
        provider: 'gowa',
        eventType: 'message.inbound',
        status: 'processing',
        payloadSanitized: sanitizeForLogs(parsed.data) as Record<string, unknown>,
      });
    }

    const result = await processInboundMessage({
      phone: parsed.data.phone,
      text: parsed.data.text,
      buttonId: parsed.data.buttonId,
      externalMessageId: parsed.data.messageId ?? parsed.data.eventId,
    });

    await db
      .update(webhookEvents)
      .set({
        status: 'processed',
        processedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(webhookEvents.eventId, parsed.data.eventId));

    logger.info('GOWA webhook processed', {
      requestId,
      service: 'WEBHOOK',
      event: 'gowa.message',
      metadata: { conversationId: result.conversationId },
    });

    return jsonOk({ processed: true, ...result }, { requestId });
  } catch (error) {
    logger.error('GOWA webhook failed', { requestId, service: 'WEBHOOK', event: 'gowa.error' });
    const { statusCode, body } = toErrorResponse(error, requestId);
    return Response.json({ ok: false, ...body }, { status: statusCode });
  }
}
