import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function SettingsPage() {
  const features = [
    { key: 'ENABLE_MOCK_WHATSAPP', label: 'WhatsApp Mock', value: process.env.ENABLE_MOCK_WHATSAPP !== 'false' },
    { key: 'ENABLE_MOCK_PAYMENTS', label: 'Paiements Mock', value: process.env.ENABLE_MOCK_PAYMENTS !== 'false' },
    { key: 'ENABLE_SIMPLYPAYE', label: 'SimplyPaye', value: process.env.ENABLE_SIMPLYPAYE === 'true' },
    { key: 'ENABLE_GOWA', label: 'GOWA', value: process.env.ENABLE_GOWA === 'true' },
    { key: 'ENABLE_MOBILE_MONEY', label: 'Mobile Money', value: process.env.ENABLE_MOBILE_MONEY !== 'false' },
    { key: 'ENABLE_IMPERSONATION', label: 'Impersonation', value: process.env.ENABLE_IMPERSONATION !== 'false' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Settings</h1>
        <p className="text-gray-muted">Configuration et feature flags (lecture seule)</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Feature flags</CardTitle>
          <CardDescription>Variables d&apos;environnement actives</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {features.map((f) => (
              <li key={f.key} className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3">
                <div>
                  <p className="font-medium text-navy-900">{f.label}</p>
                  <p className="text-xs font-mono text-gray-muted">{f.key}</p>
                </div>
                <Badge variant={f.value ? 'success' : 'secondary'}>
                  {f.value ? 'ON' : 'OFF'}
                </Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Environnement</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-gray-muted">NODE_ENV:</span>{' '}
            <span className="font-mono">{process.env.NODE_ENV ?? 'development'}</span>
          </p>
          <p>
            <span className="text-gray-muted">APP_URL:</span>{' '}
            <span className="font-mono">{process.env.APP_URL ?? 'http://localhost:3000'}</span>
          </p>
          <p>
            <span className="text-gray-muted">DATABASE:</span>{' '}
            <span className={process.env.DATABASE_URL ? 'text-emerald-600' : 'text-amber-600'}>
              {process.env.DATABASE_URL ? 'Configurée' : 'Non configurée'}
            </span>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
