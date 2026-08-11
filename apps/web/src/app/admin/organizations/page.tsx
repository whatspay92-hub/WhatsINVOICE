import { desc, isNull } from 'drizzle-orm';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/admin/empty-state';
import { tryGetDb, isDbAvailable } from '@/lib/db';
import { organizations } from '@whatsinvoice/db';

export default async function OrganizationsPage() {
  const db = tryGetDb();
  const rows =
    db && isDbAvailable()
      ? await db
          .select()
          .from(organizations)
          .where(isNull(organizations.deletedAt))
          .orderBy(desc(organizations.createdAt))
          .limit(100)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Entreprises</h1>
        <p className="text-gray-muted">Organisations inscrites via WhatsApp</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucune entreprise" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{rows.length} entreprise(s)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-muted">
                    <th className="pb-3 pr-4 font-medium">Nom légal</th>
                    <th className="pb-3 pr-4 font-medium">Pays</th>
                    <th className="pb-3 pr-4 font-medium">Statut</th>
                    <th className="pb-3 font-medium">Onboarding</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-gray-50">
                      <td className="py-3 pr-4 font-medium text-navy-900">
                        {row.legalName ?? row.tradeName ?? '—'}
                      </td>
                      <td className="py-3 pr-4">{row.country ?? '—'}</td>
                      <td className="py-3 pr-4">
                        <Badge variant={row.isActive ? 'success' : 'secondary'}>
                          {row.isActive ? 'Actif' : 'Inactif'}
                        </Badge>
                      </td>
                      <td className="py-3">{row.onboardingStatus}</td>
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
