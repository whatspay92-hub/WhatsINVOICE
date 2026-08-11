import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'WhatsInvoice — Facturez. Envoyez. Soyez payé.',
    template: '%s | WhatsInvoice',
  },
  description:
    'WhatsInvoice est la solution de facturation ultra-simple dans WhatsApp pour créer, envoyer et se faire payer plus vite. 100% WhatsApp. Mobile Money.',
  keywords: ['facturation', 'WhatsApp', 'Mobile Money', 'Afrique', 'fintech', 'WhatsInvoice'],
  icons: {
    icon: '/brand/logo.png',
    apple: '/brand/logo.png',
  },
  openGraph: {
    title: 'WhatsInvoice — Facturez. Envoyez. Soyez payé.',
    description: 'Créez, envoyez et encaissez vos factures 100% depuis WhatsApp.',
    images: ['/brand/flow-whatsapp.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
