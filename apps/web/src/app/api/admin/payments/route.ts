import { desc, eq } from 'drizzle-orm';
import { requirePermission } from '@whatsinvoice/auth';
import { jsonOk, withRequestId } from '@/lib/api';
import { requireAdminApi, getOrgFilter } from '@/lib/admin-route';
import { getDb } from '@/lib/db';
import { payments } from '@whatsinvoice/db';

export const GET = withRequestId(async (requestId) => {
  const ctx = await requireAdminApi();
  requirePermission(ctx, 'payments:read');

  const db = getDb();
  const orgId = getOrgFilter(ctx);

  const rows = orgId
    ? await db
        .select()
        .from(payments)
        .where(eq(payments.organizationId, orgId))
        .orderBy(desc(payments.createdAt))
        .limit(100)
    : await db.select().from(payments).orderBy(desc(payments.createdAt)).limit(100);

  return jsonOk({ items: rows }, { requestId });
});
