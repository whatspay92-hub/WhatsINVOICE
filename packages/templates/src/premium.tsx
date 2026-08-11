import type { CSSProperties } from 'react';
import type { InvoiceTemplateProps } from './index.js';
import { formatCents } from './index.js';

export function InvoiceTemplatePremium(props: InvoiceTemplateProps) {
  const { invoice, organization, customer, branding } = props;
  const page: CSSProperties = {
    fontFamily: 'Georgia, serif',
    color: branding.textColor,
    background: branding.backgroundColor,
    overflow: 'hidden',
  };

  return (
    <div style={page}>
      <div
        style={{
          background: branding.primaryColor,
          color: '#fff',
          padding: '36px 40px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          {branding.logoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={branding.logoDataUrl} alt="Logo" style={{ height: 52, marginBottom: 10 }} />
          ) : null}
          <div style={{ fontSize: 26, fontWeight: 700 }}>
            {organization.tradeName || organization.legalName}
          </div>
          <div style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>
            {organization.city}, {organization.country}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              display: 'inline-block',
              background: branding.secondaryColor,
              padding: '8px 16px',
              borderRadius: 4,
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            FACTURE
          </div>
          <div style={{ marginTop: 12, fontSize: 14 }}>{invoice.invoiceNumber}</div>
        </div>
      </div>

      <div style={{ padding: 40 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 24,
            marginBottom: 32,
          }}
        >
          <div style={{ background: '#F8FAFC', padding: 16, borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: branding.secondaryColor, fontWeight: 700 }}>
              ÉMETTEUR
            </div>
            <div style={{ marginTop: 8, fontSize: 13 }}>
              <div>{organization.legalName}</div>
              <div>RCCM {organization.rccm}</div>
              <div>NIF {organization.taxId}</div>
              <div>{organization.email}</div>
            </div>
          </div>
          <div
            style={{
              background: branding.secondaryColor + '18',
              padding: 16,
              borderRadius: 8,
              borderLeft: `4px solid ${branding.secondaryColor}`,
            }}
          >
            <div style={{ fontSize: 11, color: branding.primaryColor, fontWeight: 700 }}>CLIENT</div>
            <div style={{ marginTop: 8, fontSize: 16, fontWeight: 700 }}>{customer.name}</div>
            <div style={{ fontSize: 13 }}>{customer.phone}</div>
            <div style={{ fontSize: 13 }}>{customer.email}</div>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: `2px solid ${branding.primaryColor}` }}>
              <th style={{ textAlign: 'left', padding: '12px 8px' }}>Prestation</th>
              <th style={{ textAlign: 'right', padding: '12px 8px' }}>Qté</th>
              <th style={{ textAlign: 'right', padding: '12px 8px' }}>Prix</th>
              <th style={{ textAlign: 'right', padding: '12px 8px' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '14px 8px', fontSize: 14 }}>{item.description}</td>
                <td style={{ padding: '14px 8px', textAlign: 'right' }}>{item.quantity}</td>
                <td style={{ padding: '14px 8px', textAlign: 'right' }}>
                  {formatCents(item.unitPriceCents, invoice.currency)}
                </td>
                <td style={{ padding: '14px 8px', textAlign: 'right', fontWeight: 600 }}>
                  {formatCents(item.lineTotalCents, invoice.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div
          style={{
            marginTop: 28,
            marginLeft: 'auto',
            width: 280,
            background: branding.primaryColor,
            color: '#fff',
            padding: 20,
            borderRadius: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span>Sous-total</span>
            <span>{formatCents(invoice.subtotalCents, invoice.currency)}</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 12,
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            <span>Total</span>
            <span>{formatCents(invoice.totalAmountCents, invoice.currency)}</span>
          </div>
        </div>

        <div style={{ marginTop: 40, display: 'flex', justifyContent: 'flex-end', gap: 20 }}>
          {branding.signatureDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={branding.signatureDataUrl} alt="Signature" style={{ height: 56 }} />
          ) : null}
          {branding.stampDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={branding.stampDataUrl} alt="Cachet" style={{ height: 64 }} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
