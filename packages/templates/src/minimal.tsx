import type { CSSProperties } from 'react';
import type { InvoiceTemplateProps } from './index.js';
import { formatCents } from './index.js';

export function InvoiceTemplateMinimal(props: InvoiceTemplateProps) {
  const { invoice, organization, customer, branding } = props;
  const page: CSSProperties = {
    fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
    color: branding.textColor,
    background: branding.backgroundColor,
    padding: 48,
    lineHeight: 1.5,
  };

  return (
    <div style={page}>
      <div style={{ marginBottom: 40 }}>
        {branding.logoDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={branding.logoDataUrl} alt="Logo" style={{ height: 36, marginBottom: 16 }} />
        ) : null}
        <div style={{ fontSize: 18, fontWeight: 600 }}>
          {organization.tradeName || organization.legalName}
        </div>
        <div style={{ fontSize: 12, color: '#64748B' }}>
          {organization.email} · {organization.phone}
        </div>
      </div>

      <div style={{ fontSize: 32, fontWeight: 300, marginBottom: 8 }}>Facture</div>
      <div style={{ fontSize: 13, color: '#64748B', marginBottom: 32 }}>
        {invoice.invoiceNumber} · {invoice.issuedAt}
      </div>

      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 11, color: '#94A3B8', textTransform: 'uppercase' }}>À</div>
        <div style={{ fontSize: 16, fontWeight: 600 }}>{customer.name}</div>
      </div>

      {invoice.items.map((item, idx) => (
        <div
          key={idx}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '16px 0',
            borderTop: '1px solid #E2E8F0',
          }}
        >
          <div>
            <div style={{ fontWeight: 500 }}>{item.description}</div>
            <div style={{ fontSize: 12, color: '#94A3B8' }}>
              {item.quantity} × {formatCents(item.unitPriceCents, invoice.currency)}
            </div>
          </div>
          <div style={{ fontWeight: 600 }}>
            {formatCents(item.lineTotalCents, invoice.currency)}
          </div>
        </div>
      ))}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          paddingTop: 20,
          borderTop: `2px solid ${branding.primaryColor}`,
          marginTop: 8,
          fontSize: 20,
          fontWeight: 600,
        }}
      >
        <span>Total</span>
        <span>{formatCents(invoice.totalAmountCents, invoice.currency)}</span>
      </div>

      {(branding.signatureDataUrl || branding.stampDataUrl) && (
        <div style={{ marginTop: 48, opacity: 0.9 }}>
          {branding.signatureDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={branding.signatureDataUrl} alt="Signature" style={{ height: 40 }} />
          ) : null}
          {branding.stampDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={branding.stampDataUrl}
              alt="Cachet"
              style={{ height: 48, marginLeft: 16 }}
            />
          ) : null}
        </div>
      )}

      <div style={{ marginTop: 40, fontSize: 11, color: '#94A3B8' }}>
        {organization.rccm} · {organization.taxId}
        {invoice.notes ? ` · ${invoice.notes}` : ''}
      </div>
    </div>
  );
}
