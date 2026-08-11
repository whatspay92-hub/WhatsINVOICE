import { desc, isNull } from 'drizzle-orm';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/admin/empty-state';
import { tryGetDb, isDbAvailable } from '@/lib/db';
import { conversations } from '@whatsinvoice/db';

export default async function ConversationsPage() {
  const db = tryGetDb();
  const rows =
    db && isDbAvailable()
      ? await db
          .select()
          .from(conversations)
          .where(isNull(conversations.deletedAt))
          .orderBy(desc(conversations.lastMessageAt))
          .limit(50)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Conversations</h1>
        <p className="text-gray-muted">Historique des conversations WhatsApp</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="Aucune conversation"
          description={
            isDbAvailable()
              ? 'Les conversations apparaîtront ici après réception de messages.'
              : 'Configurez DATABASE_URL pour afficher les conversations.'
          }
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{rows.length} conversation(s)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-muted">
                    <th className="pb-3 pr-4 font-medium">Téléphone</th>
                    <th className="pb-3 pr-4 font-medium">État</th>
                    <th className="pb-3 pr-4 font-medium">Statut</th>
                    <th className="pb-3 font-medium">Dernier message</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-gray-50">
                      <td className="py-3 pr-4 font-mono text-navy-900">{row.phone}</td>
                      <td className="py-3 pr-4">{row.state}</td>
                      <td className="py-3 pr-4">
                        <Badge variant="secondary">{row.status}</Badge>
                      </td>
                      <td className="py-3 text-gray-muted">
                        {row.lastMessageAt?.toLocaleString('fr-FR') ?? '—'}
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
