import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function WhatsAppPage() {
  const mockEnabled = process.env.ENABLE_MOCK_WHATSAPP !== 'false';
  const gowaEnabled = process.env.ENABLE_GOWA === 'true';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">WhatsApp</h1>
        <p className="text-gray-muted">Configuration des providers de messagerie</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Mock Provider</CardTitle>
            <CardDescription>Développement et tests locaux</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant={mockEnabled ? 'success' : 'secondary'}>
              {mockEnabled ? 'Activé' : 'Désactivé'}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>GOWA</CardTitle>
            <CardDescription>Gateway WhatsApp self-hosted</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant={gowaEnabled ? 'success' : 'secondary'}>
              {gowaEnabled ? 'Activé' : 'Désactivé'}
            </Badge>
            {gowaEnabled && (
              <p className="mt-2 text-sm text-gray-muted">
                Webhook: /api/webhooks/gowa
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
