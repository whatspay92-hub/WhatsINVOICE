import { sql, eq, and, gte } from 'drizzle-orm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/admin/stat-card';
import { Activity, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { tryGetDb, isDbAvailable } from '@/lib/db';
import { jobs, webhookEvents, payments } from '@whatsinvoice/db';

export default async function MonitoringPage() {
  const db = tryGetDb();
  let pendingJobs = 0;
  let failedWebhooks = 0;
  let pendingPayments = 0;
  let successPayments24h = 0;

  if (db && isDbAvailable()) {
    try {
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

      pendingJobs = jobsPending?.count ?? 0;
      failedWebhooks = webhooksFailed?.count ?? 0;
      pendingPayments = payPending?.count ?? 0;
      successPayments24h = paySuccess?.count ?? 0;
    } catch {
      // zeros
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Monitoring</h1>
        <p className="text-gray-muted">Santé du système en temps réel</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Jobs en attente" value={pendingJobs} icon={Clock} />
        <StatCard title="Webhooks échoués" value={failedWebhooks} icon={AlertTriangle} />
        <StatCard title="Paiements pending" value={pendingPayments} icon={Activity} />
        <StatCard
          title="Succès (24h)"
          value={successPayments24h}
          icon={CheckCircle}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>État des services</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            <li className="flex justify-between">
              <span>Base de données</span>
              <span className={isDbAvailable() ? 'text-emerald-600' : 'text-amber-600'}>
                {isDbAvailable() ? 'Connectée' : 'Non configurée'}
              </span>
            </li>
            <li className="flex justify-between">
              <span>WhatsApp Mock</span>
              <span className="text-emerald-600">Opérationnel</span>
            </li>
            <li className="flex justify-between">
              <span>Paiements Mock</span>
              <span className="text-emerald-600">Opérationnel</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
