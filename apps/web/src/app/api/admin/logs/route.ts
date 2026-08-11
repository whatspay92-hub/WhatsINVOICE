import { desc, eq, and } from 'drizzle-orm';
import { requirePermission } from '@whatsinvoice/auth';
import { jsonOk, withRequestId } from '@/lib/api';
import { requireAdminApi, getOrgFilter } from '@/lib/admin-route';
import { getDb } from '@/lib/db';
import { systemLogs } from '@whatsinvoice/db';

export const GET = withRequestId(async (requestId, request) => {
  const ctx = await requireAdminApi();
  requirePermission(ctx, 'logs:read');

  const url = new URL(request.url);
  const levelParam = url.searchParams.get('level');
  const orgId = getOrgFilter(ctx);
  const db = getDb();
  const rows =
    levelParam && orgId
      ? await db
          .select()
          .from(systemLogs)
          .where(
            and(
              eq(systemLogs.level, levelParam as 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL'),
              eq(systemLogs.organizationId, orgId),
            ),
          )
          .orderBy(desc(systemLogs.createdAt))
          .limit(200)
      : levelParam
        ? await db
            .select()
            .from(systemLogs)
            .where(eq(systemLogs.level, levelParam as 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL'))
            .orderBy(desc(systemLogs.createdAt))
            .limit(200)
        : orgId
          ? await db
              .select()
              .from(systemLogs)
              .where(eq(systemLogs.organizationId, orgId))
              .orderBy(desc(systemLogs.createdAt))
              .limit(200)
          : await db.select().from(systemLogs).orderBy(desc(systemLogs.createdAt)).limit(200);

  return jsonOk({ items: rows }, { requestId });
});
