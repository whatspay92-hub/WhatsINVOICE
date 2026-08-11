import { desc, eq } from 'drizzle-orm';
import { requirePermission } from '@whatsinvoice/auth';
import { jsonOk, withRequestId } from '@/lib/api';
import { requireAdminApi, getOrgFilter } from '@/lib/admin-route';
import { getDb } from '@/lib/db';
import { subscriptions } from '@whatsinvoice/db';

export const GET = withRequestId(async (requestId) => {
  const ctx = await requireAdminApi();
  requirePermission(ctx, 'subscriptions:read');

  const db = getDb();
  const orgId = getOrgFilter(ctx);

  const rows = orgId
    ? await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.organizationId, orgId))
        .orderBy(desc(subscriptions.createdAt))
        .limit(100)
    : await db.select().from(subscriptions).orderBy(desc(subscriptions.createdAt)).limit(100);

  return jsonOk({ items: rows }, { requestId });
});
