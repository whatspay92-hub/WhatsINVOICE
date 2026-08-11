import { desc } from 'drizzle-orm';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/admin/empty-state';
import { tryGetDb, isDbAvailable } from '@/lib/db';
import { auditLogs } from '@whatsinvoice/db';

export default async function AuditPage() {
  const db = tryGetDb();
  const rows =
    db && isDbAvailable()
      ? await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Audit</h1>
        <p className="text-gray-muted">Journal des actions administratives</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucune entrée d'audit" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{rows.length} entrée(s)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-muted">
                    <th className="pb-3 pr-4 font-medium">Action</th>
                    <th className="pb-3 pr-4 font-medium">Acteur</th>
                    <th className="pb-3 pr-4 font-medium">Ressource</th>
                    <th className="pb-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-gray-50">
                      <td className="py-3 pr-4">
                        <Badge variant="outline">{row.action}</Badge>
                      </td>
                      <td className="py-3 pr-4">
                        {row.actorType}:{row.actorId?.slice(0, 8) ?? '—'}
                      </td>
                      <td className="py-3 pr-4">
                        {row.resourceType ?? '—'} {row.resourceId?.slice(0, 8) ?? ''}
                      </td>
                      <td className="py-3">{row.createdAt.toLocaleString('fr-FR')}</td>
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
