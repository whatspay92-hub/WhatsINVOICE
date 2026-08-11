import { z } from 'zod';
import { desc, eq } from 'drizzle-orm';
import { NotFoundError, ValidationError } from '@whatsinvoice/shared';
import { requirePermission } from '@whatsinvoice/auth';
import { createRequestId, toErrorResponse } from '@whatsinvoice/shared';
import { jsonOk } from '@/lib/api';
import { requireAdminApi } from '@/lib/admin-route';
import { writeAuditLog } from '@/lib/audit';
import { getDb } from '@/lib/db';
import { webhookEvents } from '@whatsinvoice/db';

export async function GET() {
  const requestId = createRequestId();
  try {
    const ctx = await requireAdminApi();
    requirePermission(ctx, 'webhooks:read');

    const db = getDb();
    const rows = await db
      .select()
      .from(webhookEvents)
      .orderBy(desc(webhookEvents.createdAt))
      .limit(100);

    return jsonOk({ items: rows }, { requestId });
  } catch (error) {
    const { statusCode, body } = toErrorResponse(error, requestId);
    return Response.json({ ok: false, ...body }, { status: statusCode });
  }
}

const retrySchema = z.object({
  id: z.string().uuid(),
});

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const ctx = await requireAdminApi();
    requirePermission(ctx, 'webhooks:retry');

    const body: unknown = await request.json();
    const parsed = retrySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError('Invalid request', parsed.error.flatten());
    }

    const db = getDb();
    const [event] = await db
      .select()
      .from(webhookEvents)
      .where(eq(webhookEvents.id, parsed.data.id))
      .limit(1);

    if (!event) throw new NotFoundError('Webhook event');

    await db
      .update(webhookEvents)
      .set({
        status: 'received',
        attempts: 0,
        lastError: null,
        nextRetryAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(webhookEvents.id, parsed.data.id));

    await writeAuditLog({
      action: 'RETRY_WEBHOOK',
      actorType: 'admin',
      actorId: ctx.adminUserId,
      resourceType: 'webhook_event',
      resourceId: parsed.data.id,
    });

    return jsonOk({ retried: true }, { requestId });
  } catch (error) {
    const { statusCode, body } = toErrorResponse(error, requestId);
    return Response.json({ ok: false, ...body }, { status: statusCode });
  }
}
