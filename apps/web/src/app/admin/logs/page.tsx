import { desc } from 'drizzle-orm';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/admin/empty-state';
import { tryGetDb, isDbAvailable } from '@/lib/db';
import { systemLogs } from '@whatsinvoice/db';

export default async function LogsPage() {
  const db = tryGetDb();
  const rows =
    db && isDbAvailable()
      ? await db.select().from(systemLogs).orderBy(desc(systemLogs.createdAt)).limit(100)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Logs</h1>
        <p className="text-gray-muted">Journaux système</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucun log" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{rows.length} entrée(s)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 font-mono text-xs">
              {rows.map((row) => (
                <div
                  key={row.id}
                  className="rounded-lg border border-gray-100 bg-gray-soft p-3"
                >
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        row.level === 'ERROR' || row.level === 'FATAL'
                          ? 'destructive'
                          : 'secondary'
                      }
                    >
                      {row.level}
                    </Badge>
                    <span className="text-gray-muted">{row.service}</span>
                    <span className="ml-auto text-gray-muted">
                      {row.createdAt.toLocaleString('fr-FR')}
                    </span>
                  </div>
                  <p className="mt-1 text-navy-900">{row.message}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
