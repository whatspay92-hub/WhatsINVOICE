import { desc, isNull } from 'drizzle-orm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/admin/empty-state';
import { tryGetDb, isDbAvailable } from '@/lib/db';
import { storageObjects } from '@whatsinvoice/db';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function StoragePage() {
  const db = tryGetDb();
  const rows =
    db && isDbAvailable()
      ? await db
          .select()
          .from(storageObjects)
          .where(isNull(storageObjects.deletedAt))
          .orderBy(desc(storageObjects.createdAt))
          .limit(100)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Storage</h1>
        <p className="text-gray-muted">Objets stockés (logos, PDF, cachets)</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucun objet" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{rows.length} objet(s)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-muted">
                    <th className="pb-3 pr-4 font-medium">Clé</th>
                    <th className="pb-3 pr-4 font-medium">Type MIME</th>
                    <th className="pb-3 font-medium">Taille</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-gray-50">
                      <td className="py-3 pr-4 font-mono text-xs text-navy-900">{row.key}</td>
                      <td className="py-3 pr-4">{row.mimeType}</td>
                      <td className="py-3">{formatBytes(row.size)}</td>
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
