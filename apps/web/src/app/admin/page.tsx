import { sql, eq, isNull, and, gte } from 'drizzle-orm';
import {
  Building2,
  CreditCard,
  FileText,
  MessageSquare,
  Users,
} from 'lucide-react';
import { StatCard } from '@/components/admin/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { isDbAvailable, tryGetDb } from '@/lib/db';
import {
  conversations,
  customers,
  invoices,
  organizations,
  payments,
} from '@whatsinvoice/db';

export default async function AdminDashboardPage() {
  const dbAvailable = isDbAvailable();
  let stats = {
    organizations: 0,
    conversations: 0,
    invoices: 0,
    payments: 0,
    clients: 0,
    revenueCents: 0,
  };

  if (dbAvailable) {
    try {
      const db = tryGetDb();
      if (db) {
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

        stats = {
          organizations: orgCount?.count ?? 0,
          conversations: convCount?.count ?? 0,
          invoices: invCount?.count ?? 0,
          payments: payCount?.count ?? 0,
          clients: clientCount?.count ?? 0,
          revenueCents: revenue?.total ?? 0,
        };
      }
    } catch {
      // graceful fallback to zeros
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Tableau de bord</h1>
        <p className="text-gray-muted">Vue d&apos;ensemble de votre activité WhatsInvoice</p>
        {!dbAvailable && (
          <p className="mt-2 text-sm text-amber-600">
            Base de données non configurée — métriques en mode démo.
          </p>
        )}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard title="Entreprises" value={stats.organizations} icon={Building2} />
        <StatCard title="Conversations" value={stats.conversations} icon={MessageSquare} />
        <StatCard title="Factures" value={stats.invoices} icon={FileText} />
        <StatCard title="Paiements" value={stats.payments} icon={CreditCard} />
        <StatCard title="Clients" value={stats.clients} icon={Users} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Revenus (30 jours)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold text-emerald-600">
            {(stats.revenueCents / 100).toLocaleString('fr-FR', {
              style: 'currency',
              currency: 'USD',
            })}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
