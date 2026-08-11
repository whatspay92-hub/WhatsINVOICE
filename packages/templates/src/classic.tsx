import type { CSSProperties } from 'react';
import type { InvoiceTemplateProps } from './index.js';
import { formatCents } from './index.js';

export function InvoiceTemplateClassic(props: InvoiceTemplateProps) {
  const { invoice, organization, customer, branding } = props;
  const page: CSSProperties = {
    fontFamily: 'Times New Roman, Times, serif',
    color: branding.textColor,
    background: branding.backgroundColor,
    padding: 48,
    border: `1px solid ${branding.primaryColor}`,
  };

  return (
    <div style={page}>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        {branding.logoDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={branding.logoDataUrl} alt="Logo" style={{ height: 40, marginBottom: 8 }} />
        ) : null}
        <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: 2 }}>
          {organization.legalName}
        </div>
        <div style={{ fontSize: 11, marginTop: 6 }}>
          {organization.address}, {organization.city}, {organization.country}
        </div>
        <div style={{ fontSize: 11 }}>
          RCCM: {organization.rccm} | ID: {organization.nationalId} | NIF: {organization.taxId}
        </div>
        <div style={{ fontSize: 11 }}>
          {organization.phone} | {organization.email}
        </div>
      </div>

      <hr style={{ borderColor: branding.primaryColor }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', margin: '20px 0' }}>
        <div>
          <strong>Client</strong>
          <div>{customer.name}</div>
          <div style={{ fontSize: 12 }}>{customer.address}</div>
          <div style={{ fontSize: 12 }}>{customer.phone}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div>
            <strong>Facture N°</strong> {invoice.invoiceNumber}
          </div>
          <div>
            <strong>Date</strong> {invoice.issuedAt}
          </div>
          <div>
            <strong>Échéance</strong> {invoice.dueDate ?? '—'}
          </div>
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr>
            {['Description', 'Qté', 'Prix unitaire', 'Montant'].map((h) => (
              <th
                key={h}
                style={{
                  border: `1px solid ${branding.primaryColor}`,
                  padding: 8,
                  textAlign: h === 'Description' ? 'left' : 'right',
                  background: '#F8FAFC',
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, idx) => (
            <tr key={idx}>
              <td style={{ border: '1px solid #CBD5E1', padding: 8 }}>{item.description}</td>
              <td style={{ border: '1px solid #CBD5E1', padding: 8, textAlign: 'right' }}>
                {item.quantity}
              </td>
              <td style={{ border: '1px solid #CBD5E1', padding: 8, textAlign: 'right' }}>
                {formatCents(item.unitPriceCents, invoice.currency)}
              </td>
              <td style={{ border: '1px solid #CBD5E1', padding: 8, textAlign: 'right' }}>
                {formatCents(item.lineTotalCents, invoice.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: 16, textAlign: 'right', fontSize: 13 }}>
        <div>Sous-total: {formatCents(invoice.subtotalCents, invoice.currency)}</div>
        <div>Taxes: {formatCents(invoice.taxAmountCents, invoice.currency)}</div>
        <div style={{ fontWeight: 700, fontSize: 16, marginTop: 6 }}>
          Total dû: {formatCents(invoice.totalAmountCents, invoice.currency)}
        </div>
      </div>

      <div style={{ marginTop: 48, display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 11, maxWidth: 280 }}>
          Conditions de paiement: paiement à réception sauf accord contraire.
          {invoice.notes ? ` ${invoice.notes}` : ''}
        </div>
        <div style={{ textAlign: 'center' }}>
          {branding.signatureDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={branding.signatureDataUrl} alt="Signature" style={{ height: 48 }} />
          ) : null}
          <div style={{ fontSize: 11, marginTop: 4 }}>Signature / Cachet</div>
          {branding.stampDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={branding.stampDataUrl} alt="Cachet" style={{ height: 56, marginTop: 4 }} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
