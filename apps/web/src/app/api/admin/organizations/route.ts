import { desc, eq, isNull, and } from 'drizzle-orm';
import { requirePermission } from '@whatsinvoice/auth';
import { jsonOk, withRequestId } from '@/lib/api';
import { requireAdminApi, getOrgFilter } from '@/lib/admin-route';
import { getDb } from '@/lib/db';
import { organizations } from '@whatsinvoice/db';

export const GET = withRequestId(async (requestId) => {
  const ctx = await requireAdminApi();
  requirePermission(ctx, 'organizations:read');

  const db = getDb();
  const orgId = getOrgFilter(ctx);

  const rows = await db
    .select()
    .from(organizations)
    .where(
      orgId
        ? and(eq(organizations.id, orgId), isNull(organizations.deletedAt))
        : isNull(organizations.deletedAt),
    )
    .orderBy(desc(organizations.createdAt))
    .limit(100);

  return jsonOk({ items: rows }, { requestId });
});
