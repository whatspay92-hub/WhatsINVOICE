import { z } from 'zod';
import { desc, eq, isNull, and } from 'drizzle-orm';
import { NotFoundError, ValidationError } from '@whatsinvoice/shared';
import { requirePermission } from '@whatsinvoice/auth';
import { createRequestId, toErrorResponse } from '@whatsinvoice/shared';
import { jsonOk } from '@/lib/api';
import { requireAdminApi, getOrgFilter } from '@/lib/admin-route';
import { writeAuditLog } from '@/lib/audit';
import { getDb } from '@/lib/db';
import { conversations } from '@whatsinvoice/db';

export async function GET() {
  const requestId = createRequestId();
  try {
    const ctx = await requireAdminApi();
    requirePermission(ctx, 'conversations:read');

    const db = getDb();
    const orgId = getOrgFilter(ctx);

    const rows = await db
      .select()
      .from(conversations)
      .where(
        orgId
          ? and(eq(conversations.organizationId, orgId), isNull(conversations.deletedAt))
          : isNull(conversations.deletedAt),
      )
      .orderBy(desc(conversations.lastMessageAt))
      .limit(100);

    return jsonOk({ items: rows }, { requestId });
  } catch (error) {
    const { statusCode, body } = toErrorResponse(error, requestId);
    return Response.json({ ok: false, ...body }, { status: statusCode });
  }
}

const deleteSchema = z.object({
  id: z.string().uuid(),
});

export async function DELETE(request: Request) {
  const requestId = createRequestId();
  try {
    const ctx = await requireAdminApi();
    requirePermission(ctx, 'conversations:delete');

    const body: unknown = await request.json();
    const parsed = deleteSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError('Invalid request', parsed.error.flatten());
    }

    const db = getDb();
    const orgId = getOrgFilter(ctx);

    const [conv] = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, parsed.data.id), isNull(conversations.deletedAt)))
      .limit(1);

    if (!conv) throw new NotFoundError('Conversation');
    if (orgId && conv.organizationId !== orgId) {
      throw new NotFoundError('Conversation');
    }

    await db
      .update(conversations)
      .set({
        deletedAt: new Date(),
        deletedBy: ctx.adminUserId,
        updatedAt: new Date(),
      })
      .where(eq(conversations.id, parsed.data.id));

    await writeAuditLog({
      action: 'DELETE_CONVERSATION',
      actorType: 'admin',
      actorId: ctx.adminUserId,
      organizationId: conv.organizationId ?? undefined,
      resourceType: 'conversation',
      resourceId: parsed.data.id,
    });

    return jsonOk({ deleted: true }, { requestId });
  } catch (error) {
    const { statusCode, body } = toErrorResponse(error, requestId);
    return Response.json({ ok: false, ...body }, { status: statusCode });
  }
}
