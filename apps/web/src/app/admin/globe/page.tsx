import { sql, isNull } from 'drizzle-orm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/admin/empty-state';
import { tryGetDb, isDbAvailable } from '@/lib/db';
import { organizations } from '@whatsinvoice/db';

const COUNTRY_LABELS: Record<string, string> = {
  CD: 'RD Congo',
  CG: 'Congo',
  CM: 'Cameroun',
  CI: 'Côte d\'Ivoire',
  SN: 'Sénégal',
  NG: 'Nigeria',
  KE: 'Kenya',
  GH: 'Ghana',
  ZA: 'Afrique du Sud',
};

export default async function GlobePage() {
  const db = tryGetDb();
  let countryStats: Array<{ country: string; count: number }> = [];

  if (db && isDbAvailable()) {
    try {
      const orgByCountry = await db
        .select({
          country: organizations.country,
          count: sql<number>`count(*)::int`,
        })
        .from(organizations)
        .where(isNull(organizations.deletedAt))
        .groupBy(organizations.country);

      countryStats = orgByCountry
        .filter((r) => r.country)
        .map((r) => ({
          country: r.country!,
          count: r.count,
        }))
        .sort((a, b) => b.count - a.count);
    } catch {
      // fallback empty
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Globe</h1>
        <p className="text-gray-muted">Répartition géographique des entreprises</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Carte simplifiée</CardTitle>
        </CardHeader>
        <CardContent>
          <svg viewBox="0 0 800 400" className="w-full max-h-64 text-emerald-200" aria-hidden>
            <rect width="800" height="400" fill="#E8EDF4" rx="12" />
            <ellipse cx="400" cy="200" rx="320" ry="140" fill="#C5D4E4" />
            <ellipse cx="380" cy="180" rx="60" ry="80" fill="#10B981" opacity="0.4" />
            <ellipse cx="420" cy="220" rx="40" ry="50" fill="#10B981" opacity="0.5" />
            <ellipse cx="200" cy="150" rx="50" ry="40" fill="#10B981" opacity="0.3" />
            <ellipse cx="600" cy="170" rx="45" ry="35" fill="#10B981" opacity="0.35" />
          </svg>
          <p className="mt-2 text-xs text-gray-muted">
            Représentation SVG légère — three.js chargé uniquement si ENABLE_GLOBE avec lib dédiée.
          </p>
        </CardContent>
      </Card>

      {countryStats.length === 0 ? (
        <EmptyState title="Aucune donnée géographique" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Par pays</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {countryStats.map((stat) => (
                <li
                  key={stat.country}
                  className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3"
                >
                  <span className="font-medium text-navy-900">
                    {COUNTRY_LABELS[stat.country] ?? stat.country}
                  </span>
                  <span className="text-sm text-gray-muted">{stat.count} entreprise(s)</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
