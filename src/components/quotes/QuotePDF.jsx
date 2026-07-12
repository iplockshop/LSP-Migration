import React from 'react';
import { format } from "date-fns";
import { useQuery } from '@tanstack/react-query';
import { api } from "@/api/apiClient"; // UPDATED

export default function QuotePDF({ quote }) {
  const { data: appSettings } = useQuery({
    queryKey: ['app-settings'],
    queryFn: async () => {
      const results = await api.get("/app-settings").then(res => res.data); // UPDATED
      return results.length > 0 ? results[0] : null;
    },
  });

  if (!quote) {
    return <div className="p-8 text-center text-red-600">No quote data provided</div>;
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  return (
    <div className="bg-white p-8" style={{
      fontFamily: 'Arial, sans-serif',
      fontSize: '10pt',
      color: '#000',
      maxWidth: '8.5in',
      margin: '0 auto'
    }}>
      {/* Header Section */}
      <table style={{ width: '100%', marginBottom: '20px', borderBottom: '2px solid #ccc', paddingBottom: '15px' }}>
        <tbody>
          <tr>
            <td style={{ width: '50%', verticalAlign: 'top' }}>
              <table style={{ width: '100%' }}>
                <tbody>
                  <tr>
                    <td style={{ paddingRight: '15px', verticalAlign: 'top' }}>
                      {appSettings?.invoice_logo ? (
                        <img
                          src={appSettings.invoice_logo}
                          alt="Company Logo"
                          style={{ width: '100px', height: '100px', objectFit: 'contain' }}
                        />
                      ) : (
                        <div style={{
                          width: '100px',
                          height: '100px',
                          background: 'linear-gradient(135deg, #0B1F3F, #2C3E50)',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#D4AF37',
                          fontSize: '32pt',
                          fontWeight: 'bold'
                        }}>
                          {(appSettings?.company_name || 'L').charAt(0)}
                        </div>
                      )}
                    </td>
                    <td style={{ verticalAlign: 'top', fontSize: '9pt', lineHeight: '1.4' }}>
                      <div style={{ fontWeight: 'bold', fontSize: '12pt', marginBottom: '5px' }}>
                        {appSettings?.company_name || 'Locksmith Pro'}
                      </div>
                      <div>{appSettings?.company_address_line_1 || '123 Main Street'}</div>
                      <div>{appSettings?.company_city_state_zip || 'City, ST 12345'}</div>
                      <div style={{ marginTop: '5px' }}>Phone: {appSettings?.company_phone || '(555) 123-4567'}</div>
                      <div>Email: {appSettings?.company_email || 'info@locksmithpro.com'}</div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>

            <td style={{ width: '50%', verticalAlign: 'top', textAlign: 'right' }}>
              <h1 style={{ fontSize: '24pt', fontWeight: 'bold', color: '#1a202c', marginBottom: '10px' }}>QUOTE</h1>
              <table style={{ borderCollapse: 'collapse', border: '1px solid #a0aec0', marginLeft: 'auto' }}>
                <tbody>
                  <tr>
                    <td style={{ border: '1px solid #a0aec0', backgroundColor: '#e2e8f0', padding: '8px 16px', fontWeight: 'bold', fontSize: '0.875rem' }}>DATE</td>
                    <td style={{ border: '1px solid #a0aec0', backgroundColor: '#e2e8f0', padding: '8px 16px', fontWeight: 'bold', fontSize: '0.875rem' }}>QUOTE #</td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #a0aec0', padding: '8px 16px' }}>{format(new Date(quote.date), 'M/d/yyyy')}</td>
                    <td style={{ border: '1px solid #a0aec0', padding: '8px 16px' }}>{quote.quote_number}</td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Bill To */}
      <div style={{ marginBottom: '24px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #a0aec0' }}>
          <thead>
            <tr>
              <th style={{ border: '1px solid #a0aec0', backgroundColor: '#a0aec0', color: 'white', padding: '8px 16px', textAlign: 'left', fontWeight: 'bold' }}>BILL TO</th>
              <th style={{ border: '1px solid #a0aec0', backgroundColor: '#a0aec0', color: 'white', padding: '8px 16px', textAlign: 'left', fontWeight: 'bold' }}>SHIP TO</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ border: '1px solid #a0aec0', padding: '24px 16px', verticalAlign: 'top' }}>
                <p style={{ fontWeight: 'bold' }}>{quote.customer_name}</p>
                {quote.customer_address && <p>{quote.customer_address}</p>}
              </td>
              <td style={{ border: '1px solid #a0aec0', padding: '24px 16px', verticalAlign: 'top' }}>
                <p style={{ fontWeight: 'bold' }}>{quote.customer_name}</p>
                {quote.customer_address && <p>{quote.customer_address}</p>}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Valid Until */}
      {quote.valid_until && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
          <table style={{ borderCollapse: 'collapse', border: '1px solid #a0aec0' }}>
            <thead>
              <tr>
                <th style={{ backgroundColor: '#a0aec0', color: 'white', padding: '8px 16px', fontWeight: 'bold' }}>VALID UNTIL</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: '8px 16px' }}>
                  {format(new Date(quote.valid_until), 'M/d/yyyy')}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Items */}
      <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #a0aec0', marginBottom: '24px' }}>
        <thead>
          <tr style={{ backgroundColor: '#a0aec0', color: 'white' }}>
            <th style={{ padding: '8px 16px', textAlign: 'left' }}>ITEM</th>
            <th style={{ padding: '8px 16px', textAlign: 'left' }}>DESCRIPTION</th>
            <th style={{ padding: '8px 16px', textAlign: 'center' }}>QTY</th>
            <th style={{ padding: '8px 16px', textAlign: 'right' }}>RATE</th>
            <th style={{ padding: '8px 16px', textAlign: 'right' }}>AMOUNT</th>
          </tr>
        </thead>
        <tbody>
          {quote.items?.map((item, index) => (
            <tr key={index}>
              <td style={{ padding: '12px 16px' }}>{item.product_name}</td>
              <td style={{ padding: '12px 16px' }}>{item.description}</td>
              <td style={{ padding: '12px 16px', textAlign: 'center' }}>{item.quantity}</td>
              <td style={{ padding: '12px 16px', textAlign: 'right' }}>{formatCurrency(item.unit_price)}</td>
              <td style={{ padding: '12px 16px', textAlign: 'right' }}>{formatCurrency(item.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <table style={{ borderCollapse: 'collapse', border: '1px solid #a0aec0' }}>
          <tbody>
            <tr>
              <td style={{ padding: '8px 16px', textAlign: 'right', fontWeight: 'bold' }}>Subtotal</td>
              <td style={{ padding: '8px 16px', textAlign: 'right' }}>{formatCurrency(quote.subtotal)}</td>
            </tr>
            <tr>
              <td style={{ padding: '8px 16px', textAlign: 'right', fontWeight: 'bold' }}>
                {quote.tax_exempt ? 'Tax Exempt' : `${quote.tax_rate}% Tax`}
              </td>
              <td style={{ padding: '8px 16px', textAlign: 'right' }}>{formatCurrency(quote.tax_amount)}</td>
            </tr>
            <tr>
              <td style={{ padding: '8px 16px', textAlign: 'right', fontWeight: 'bold' }}>Total</td>
              <td style={{ padding: '8px 16px', textAlign: 'right', fontWeight: 'bold' }}>{formatCurrency(quote.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {quote.notes && (
        <div style={{ marginTop: '32px', borderTop: '1px solid #ccc', paddingTop: '16px' }}>
          <h3 style={{ fontWeight: 'bold', marginBottom: '8px' }}>Notes:</h3>
          <p>{quote.notes}</p>
        </div>
      )}

      <div style={{ marginTop: '32px', textAlign: 'center', color: '#718096', fontSize: '0.875rem' }}>
        <p>Thank you for considering our services!</p>
        {quote.valid_until && (
          <p style={{ marginTop: '8px' }}>This quote is valid until {format(new Date(quote.valid_until), 'MMMM d, yyyy')}</p>
        )}
      </div>
    </div>
  );
}
