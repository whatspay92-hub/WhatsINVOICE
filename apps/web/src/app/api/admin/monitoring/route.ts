import { sql, eq, and, gte } from 'drizzle-orm';
import { requirePermission } from '@whatsinvoice/auth';
import { jsonOk, withRequestId } from '@/lib/api';
import { requireAdminApi } from '@/lib/admin-route';
import { tryGetDb } from '@/lib/db';
import { jobs, webhookEvents, payments } from '@whatsinvoice/db';

export const GET = withRequestId(async (requestId) => {
  const ctx = await requireAdminApi();
  requirePermission(ctx, 'monitoring:read');

  const db = tryGetDb();
  if (!db) {
    return jsonOk({ pendingJobs: 0, failedWebhooks: 0, pendingPayments: 0, successPayments24h: 0 }, { requestId });
  }

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [jobsPending] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(jobs)
    .where(eq(jobs.status, 'pending'));

  const [webhooksFailed] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(webhookEvents)
    .where(eq(webhookEvents.status, 'failed'));

  const [payPending] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(payments)
    .where(eq(payments.status, 'PENDING'));

  const [paySuccess] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(payments)
    .where(and(eq(payments.status, 'SUCCESS'), gte(payments.createdAt, dayAgo)));

  return jsonOk(
    {
      pendingJobs: jobsPending?.count ?? 0,
      failedWebhooks: webhooksFailed?.count ?? 0,
      pendingPayments: payPending?.count ?? 0,
      successPayments24h: paySuccess?.count ?? 0,
    },
    { requestId },
  );
});
