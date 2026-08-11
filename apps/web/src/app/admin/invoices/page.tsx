import { desc, isNull } from 'drizzle-orm';
import { formatMoney } from '@whatsinvoice/shared';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/admin/empty-state';
import { tryGetDb, isDbAvailable } from '@/lib/db';
import { invoices } from '@whatsinvoice/db';

export default async function InvoicesPage() {
  const db = tryGetDb();
  const rows =
    db && isDbAvailable()
      ? await db
          .select()
          .from(invoices)
          .where(isNull(invoices.deletedAt))
          .orderBy(desc(invoices.createdAt))
          .limit(100)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Factures</h1>
        <p className="text-gray-muted">Toutes les factures émises</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucune facture" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{rows.length} facture(s)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-muted">
                    <th className="pb-3 pr-4 font-medium">Numéro</th>
                    <th className="pb-3 pr-4 font-medium">Montant</th>
                    <th className="pb-3 pr-4 font-medium">Statut</th>
                    <th className="pb-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-gray-50">
                      <td className="py-3 pr-4 font-mono font-medium text-navy-900">
                        {row.invoiceNumber}
                      </td>
                      <td className="py-3 pr-4">
                        {formatMoney(row.totalAmountCents, row.currency)}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={row.status === 'PAID' ? 'success' : 'secondary'}>
                          {row.status}
                        </Badge>
                      </td>
                      <td className="py-3">{row.createdAt.toLocaleDateString('fr-FR')}</td>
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
