import { INVOICE_TEMPLATES } from '@whatsinvoice/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function TemplatesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Templates</h1>
        <p className="text-gray-muted">Modèles de factures disponibles</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {INVOICE_TEMPLATES.map((template) => (
          <Card key={template}>
            <CardHeader>
              <CardTitle className="text-base">{template}</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant="success">Actif</Badge>
              <div className="mt-4 h-32 rounded-lg bg-gradient-to-br from-navy-900 to-emerald-600 opacity-80" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
