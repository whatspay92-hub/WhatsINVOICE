import { desc } from 'drizzle-orm';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/admin/empty-state';
import { tryGetDb, isDbAvailable } from '@/lib/db';
import { webhookEvents } from '@whatsinvoice/db';

export default async function WebhooksPage() {
  const db = tryGetDb();
  const rows =
    db && isDbAvailable()
      ? await db.select().from(webhookEvents).orderBy(desc(webhookEvents.createdAt)).limit(100)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Webhooks</h1>
        <p className="text-gray-muted">Événements webhook reçus (GOWA, SimplyPaye)</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucun webhook" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{rows.length} événement(s)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-muted">
                    <th className="pb-3 pr-4 font-medium">Provider</th>
                    <th className="pb-3 pr-4 font-medium">Type</th>
                    <th className="pb-3 pr-4 font-medium">Statut</th>
                    <th className="pb-3 font-medium">Tentatives</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-gray-50">
                      <td className="py-3 pr-4 font-medium text-navy-900">{row.provider}</td>
                      <td className="py-3 pr-4">{row.eventType}</td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            row.status === 'processed'
                              ? 'success'
                              : row.status === 'failed'
                                ? 'destructive'
                                : 'secondary'
                          }
                        >
                          {row.status}
                        </Badge>
                      </td>
                      <td className="py-3">
                        {row.attempts}/{row.maxAttempts}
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
