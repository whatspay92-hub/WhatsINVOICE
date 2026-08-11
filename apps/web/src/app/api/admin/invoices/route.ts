import { desc, eq, isNull, and } from 'drizzle-orm';
import { requirePermission } from '@whatsinvoice/auth';
import { jsonOk, withRequestId } from '@/lib/api';
import { requireAdminApi, getOrgFilter } from '@/lib/admin-route';
import { getDb } from '@/lib/db';
import { invoices } from '@whatsinvoice/db';

export const GET = withRequestId(async (requestId) => {
  const ctx = await requireAdminApi();
  requirePermission(ctx, 'invoices:read');

  const db = getDb();
  const orgId = getOrgFilter(ctx);

  const rows = await db
    .select()
    .from(invoices)
    .where(
      orgId
        ? and(eq(invoices.organizationId, orgId), isNull(invoices.deletedAt))
        : isNull(invoices.deletedAt),
    )
    .orderBy(desc(invoices.createdAt))
    .limit(100);

  return jsonOk({ items: rows }, { requestId });
});
