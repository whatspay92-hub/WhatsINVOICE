import type { CSSProperties } from 'react';
import type { InvoiceTemplateProps } from './index.js';
import { formatCents } from './index.js';

export function InvoiceTemplateModern(props: InvoiceTemplateProps) {
  const { invoice, organization, customer, branding } = props;
  const page: CSSProperties = {
    fontFamily: 'Helvetica, Arial, sans-serif',
    color: branding.textColor,
    background: branding.backgroundColor,
    padding: 40,
    width: '100%',
    boxSizing: 'border-box',
  };

  return (
    <div style={page}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          borderBottom: `3px solid ${branding.secondaryColor}`,
          paddingBottom: 20,
          marginBottom: 28,
        }}
      >
        <div>
          {branding.logoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={branding.logoDataUrl} alt="Logo" style={{ height: 48, marginBottom: 12 }} />
          ) : null}
          <div style={{ fontSize: 22, fontWeight: 700, color: branding.primaryColor }}>
            {organization.tradeName || organization.legalName}
          </div>
          <div style={{ fontSize: 11, opacity: 0.75, marginTop: 6 }}>
            {[organization.rccm, organization.taxId, organization.phone, organization.email]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: branding.primaryColor }}>FACTURE</div>
          <div style={{ marginTop: 8, fontSize: 13 }}>{invoice.invoiceNumber}</div>
          <div style={{ fontSize: 12, opacity: 0.7 }}>{invoice.issuedAt ?? ''}</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.6 }}>
            Facturé à
          </div>
          <div style={{ fontWeight: 600, marginTop: 4 }}>{customer.name}</div>
          <div style={{ fontSize: 12 }}>{customer.phone}</div>
          <div style={{ fontSize: 12 }}>{customer.email}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.6 }}>
            Total
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: branding.secondaryColor }}>
            {formatCents(invoice.totalAmountCents, invoice.currency)}
          </div>
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ background: branding.primaryColor, color: '#fff' }}>
            <th style={{ textAlign: 'left', padding: 10 }}>Description</th>
            <th style={{ textAlign: 'right', padding: 10 }}>Qté</th>
            <th style={{ textAlign: 'right', padding: 10 }}>Prix</th>
            <th style={{ textAlign: 'right', padding: 10 }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, idx) => (
            <tr key={idx} style={{ borderBottom: '1px solid #E2E8F0' }}>
              <td style={{ padding: 10 }}>{item.description}</td>
              <td style={{ padding: 10, textAlign: 'right' }}>{item.quantity}</td>
              <td style={{ padding: 10, textAlign: 'right' }}>
                {formatCents(item.unitPriceCents, invoice.currency)}
              </td>
              <td style={{ padding: 10, textAlign: 'right' }}>
                {formatCents(item.lineTotalCents, invoice.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
        <div style={{ width: 240, fontSize: 12 }}>
          <Row label="Sous-total" value={formatCents(invoice.subtotalCents, invoice.currency)} />
          <Row label="Taxes" value={formatCents(invoice.taxAmountCents, invoice.currency)} />
          <Row
            label="Remise"
            value={formatCents(invoice.discountAmountCents, invoice.currency)}
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 8,
              paddingTop: 8,
              borderTop: `2px solid ${branding.secondaryColor}`,
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            <span>Total</span>
            <span>{formatCents(invoice.totalAmountCents, invoice.currency)}</span>
          </div>
        </div>
      </div>

      {(branding.signatureDataUrl || branding.stampDataUrl) && (
        <div style={{ marginTop: 40, display: 'flex', gap: 24, justifyContent: 'flex-end' }}>
          {branding.signatureDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={branding.signatureDataUrl} alt="Signature" style={{ height: 56 }} />
          ) : null}
          {branding.stampDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={branding.stampDataUrl} alt="Cachet" style={{ height: 64 }} />
          ) : null}
        </div>
      )}

      {invoice.notes ? (
        <div style={{ marginTop: 32, fontSize: 11, opacity: 0.7 }}>{invoice.notes}</div>
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
