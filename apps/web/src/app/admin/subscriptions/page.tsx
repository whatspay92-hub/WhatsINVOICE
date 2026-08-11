import { desc } from 'drizzle-orm';
import { formatMoney } from '@whatsinvoice/shared';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/admin/empty-state';
import { tryGetDb, isDbAvailable } from '@/lib/db';
import { subscriptions } from '@whatsinvoice/db';

export default async function SubscriptionsPage() {
  const db = tryGetDb();
  const rows =
    db && isDbAvailable()
      ? await db.select().from(subscriptions).orderBy(desc(subscriptions.createdAt)).limit(100)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Abonnements</h1>
        <p className="text-gray-muted">Abonnements mensuels WhatsInvoice</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucun abonnement" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{rows.length} abonnement(s)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-muted">
                    <th className="pb-3 pr-4 font-medium">Plan</th>
                    <th className="pb-3 pr-4 font-medium">Montant</th>
                    <th className="pb-3 pr-4 font-medium">Statut</th>
                    <th className="pb-3 font-medium">Prochaine facturation</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-gray-50">
                      <td className="py-3 pr-4 font-medium text-navy-900">{row.planCode}</td>
                      <td className="py-3 pr-4">{formatMoney(row.amountCents, row.currency)}</td>
                      <td className="py-3 pr-4">
                        <Badge variant={row.status === 'ACTIVE' ? 'success' : 'warning'}>
                          {row.status}
                        </Badge>
                      </td>
                      <td className="py-3">
                        {row.nextBillingAt?.toLocaleDateString('fr-FR') ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
