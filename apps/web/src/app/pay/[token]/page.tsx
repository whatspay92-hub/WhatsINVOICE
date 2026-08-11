'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { CreditCard, Shield, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

interface InvoiceData {
  invoiceNumber: string;
  organizationName: string;
  customerName: string;
  amountCents: number;
  currency: string;
  status: string;
  description?: string;
}

export default function PayPage() {
  const params = useParams();
  const token = params.token as string;
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/pay/${token}`);
        const json = (await res.json()) as { ok: boolean; data?: InvoiceData; message?: string };
        if (!res.ok || !json.ok || !json.data) {
          setError(json.message ?? 'Lien de paiement invalide');
          return;
        }
        setInvoice(json.data);
      } catch {
        setError('Impossible de charger la facture');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [token]);

  async function handlePay() {
    setPaying(true);
    setError('');
    try {
      const res = await fetch(`/api/pay/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: 'mobile_money' }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setError(json.message ?? 'Paiement échoué');
        return;
      }
      setSuccess(true);
    } catch {
      setError('Erreur lors du paiement');
    } finally {
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-soft p-4">
        <Card className="w-full max-w-md">
          <CardContent className="space-y-4 p-8">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error && !invoice) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-soft p-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-8">
            <p className="text-red-600">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!invoice) return null;

  const amount = (invoice.amountCents / 100).toLocaleString('fr-FR', {
    style: 'currency',
    currency: invoice.currency,
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-navy-900 to-navy-800">
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 font-bold text-white text-xl">
            W
          </div>
          <h1 className="text-2xl font-bold text-white">WhatsInvoice</h1>
          <p className="text-white/60">Paiement sécurisé</p>
        </div>

        <Card className="overflow-hidden shadow-xl">
          <CardHeader className="border-b bg-gray-soft">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{invoice.invoiceNumber}</CardTitle>
              <Badge variant={invoice.status === 'PAID' || success ? 'success' : 'secondary'}>
                {success ? 'PAYÉ' : invoice.status}
              </Badge>
            </div>
            <CardDescription>{invoice.organizationName}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 p-6">
            <div>
              <p className="text-sm text-gray-muted">Client</p>
              <p className="font-medium text-navy-900">{invoice.customerName}</p>
            </div>
            {invoice.description && (
              <div>
                <p className="text-sm text-gray-muted">Description</p>
                <p className="text-navy-900">{invoice.description}</p>
              </div>
            )}
            <div className="rounded-xl bg-navy-900 p-6 text-center text-white">
              <p className="text-sm text-white/70">Montant à payer</p>
              <p className="mt-1 text-4xl font-bold">{amount}</p>
            </div>

            {success ? (
              <div className="rounded-lg bg-emerald-50 p-4 text-center text-emerald-800">
                Paiement confirmé. Merci !
              </div>
            ) : invoice.status !== 'PAID' ? (
              <>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <Button
                  size="lg"
                  className="w-full gap-2"
                  onClick={handlePay}
                  disabled={paying}
                >
                  <Smartphone className="h-5 w-5" />
                  {paying ? 'Traitement...' : 'Payer via Mobile Money'}
                </Button>
                <p className="flex items-center justify-center gap-1 text-xs text-gray-muted">
                  <Shield className="h-3 w-3" />
                  Nous ne demandons jamais votre PIN
                </p>
              </>
            ) : (
              <div className="flex items-center justify-center gap-2 text-emerald-600">
                <CreditCard className="h-5 w-5" />
                Cette facture est déjà payée
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
