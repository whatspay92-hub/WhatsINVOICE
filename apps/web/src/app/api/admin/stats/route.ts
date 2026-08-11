import { eq, and, isNull, sql, gte } from 'drizzle-orm';
import { jsonOk, withRequestId } from '@/lib/api';
import { requireAdminApi } from '@/lib/admin-route';
import { tryGetDb } from '@/lib/db';
import {
  conversations,
  customers,
  invoices,
  organizations,
  payments,
} from '@whatsinvoice/db';

export const GET = withRequestId(async (requestId) => {
  await requireAdminApi();

  const db = tryGetDb();
  if (!db) {
    return jsonOk(
      {
        organizations: 0,
        conversations: 0,
        invoices: 0,
        payments: 0,
        clients: 0,
        revenueCents: 0,
      },
      { requestId },
    );
  }

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [orgCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(organizations)
    .where(isNull(organizations.deletedAt));

  const [convCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(conversations)
    .where(isNull(conversations.deletedAt));

  const [invCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(invoices)
    .where(isNull(invoices.deletedAt));

  const [payCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(payments);

  const [clientCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(customers)
    .where(isNull(customers.deletedAt));

  const [revenue] = await db
    .select({ total: sql<number>`coalesce(sum(${payments.amountCents}), 0)::int` })
    .from(payments)
    .where(and(eq(payments.status, 'SUCCESS'), gte(payments.createdAt, thirtyDaysAgo)));

  return jsonOk(
    {
      organizations: orgCount?.count ?? 0,
      conversations: convCount?.count ?? 0,
      invoices: invCount?.count ?? 0,
      payments: payCount?.count ?? 0,
      clients: clientCount?.count ?? 0,
      revenueCents: revenue?.total ?? 0,
    },
    { requestId },
  );
});
