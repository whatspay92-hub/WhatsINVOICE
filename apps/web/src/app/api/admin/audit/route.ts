import { desc, eq } from 'drizzle-orm';
import { requirePermission } from '@whatsinvoice/auth';
import { jsonOk, withRequestId } from '@/lib/api';
import { requireAdminApi, getOrgFilter } from '@/lib/admin-route';
import { getDb } from '@/lib/db';
import { auditLogs } from '@whatsinvoice/db';

export const GET = withRequestId(async (requestId) => {
  const ctx = await requireAdminApi();
  requirePermission(ctx, 'audit:read');

  const db = getDb();
  const orgId = getOrgFilter(ctx);

  const rows = orgId
    ? await db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.organizationId, orgId))
        .orderBy(desc(auditLogs.createdAt))
        .limit(200)
    : await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(200);

  return jsonOk({ items: rows }, { requestId });
});
