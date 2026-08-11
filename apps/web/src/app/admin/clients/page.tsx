import { desc, isNull } from 'drizzle-orm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/admin/empty-state';
import { tryGetDb, isDbAvailable } from '@/lib/db';
import { customers } from '@whatsinvoice/db';

export default async function ClientsPage() {
  const db = tryGetDb();
  const rows =
    db && isDbAvailable()
      ? await db
          .select()
          .from(customers)
          .where(isNull(customers.deletedAt))
          .orderBy(desc(customers.createdAt))
          .limit(100)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Clients</h1>
        <p className="text-gray-muted">Clients de facturation par entreprise</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucun client" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{rows.length} client(s)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-muted">
                    <th className="pb-3 pr-4 font-medium">Nom</th>
                    <th className="pb-3 pr-4 font-medium">Téléphone</th>
                    <th className="pb-3 pr-4 font-medium">Email</th>
                    <th className="pb-3 font-medium">Ville</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-gray-50">
                      <td className="py-3 pr-4 font-medium text-navy-900">{row.name}</td>
                      <td className="py-3 pr-4 font-mono">{row.phone ?? '—'}</td>
                      <td className="py-3 pr-4">{row.email ?? '—'}</td>
                      <td className="py-3">{row.city ?? '—'}</td>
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
