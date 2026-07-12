import { format } from "date-fns";

/**
 * Generates styled HTML email for invoices or estimates
 * @param {Object} document - Invoice or estimate object
 * @param {Object} appSettings - Company settings
 * @param {String} type - 'invoice' or 'estimate'
 * @param {String} pdfUrl - Public URL to download PDF
 * @returns {Object} { subject, htmlBody }
 */
export function generateEmailHTML(document, appSettings, type = 'invoice', pdfUrl = null) {
  const isInvoice = type === 'invoice';
  const documentNumber = isInvoice ? document.invoice_number : document.quote_number;
  const documentLabel = isInvoice ? 'Invoice' : 'Estimate';
  const businessName = appSettings?.company_name || 'Our Company';
  const businessPhone = appSettings?.company_phone || '';
  const businessEmail = appSettings?.company_email || '';
  const businessAddress = appSettings?.company_address_line_1 || '';
  const businessCityStateZip = appSettings?.company_city_state_zip || '';
  const logoUrl = appSettings?.invoice_logo || null;

  const subject = `Your ${documentLabel} #${documentNumber} from ${businessName}`;

  // Format currency helper
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  // Generate line items rows
  const items = document.items || [];
  const lineItemsHTML = items.map((item, index) => `
    <tr style="background-color: ${index % 2 === 0 ? '#f9fafb' : '#ffffff'};">
      <td style="padding: 12px 8px; border-bottom: 1px solid #e5e7eb; font-size: 14px; color: #374151;">
        <strong>${item.product_name || 'Item'}</strong>
        ${item.description ? `<br><span style="font-size: 12px; color: #6b7280;">${item.description}</span>` : ''}
      </td>
      <td style="padding: 12px 8px; border-bottom: 1px solid #e5e7eb; font-size: 14px; color: #374151; text-align: center;">${item.quantity || 0}</td>
      <td style="padding: 12px 8px; border-bottom: 1px solid #e5e7eb; font-size: 14px; color: #374151; text-align: right;">${formatCurrency(item.unit_price)}</td>
      <td style="padding: 12px 8px; border-bottom: 1px solid #e5e7eb; font-size: 14px; color: #374151; text-align: right; font-weight: 600;">${formatCurrency(item.total)}</td>
    </tr>
  `).join('');

  // Calculate balance for invoices
  const balance = isInvoice ? (document.total || 0) - (document.amount_paid || 0) : null;

  const htmlBody = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${documentLabel} #${documentNumber}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f3f4f6;">
    <tr>
      <td style="padding: 20px 10px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width: 640px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #0B1F3F 0%, #2C3E50 100%); padding: 24px 30px; border-radius: 8px 8px 0 0;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="vertical-align: middle;">
                    ${logoUrl 
                      ? `<img src="${logoUrl}" alt="${businessName}" style="max-height: 50px; max-width: 150px;">`
                      : `<div style="width: 50px; height: 50px; background: linear-gradient(135deg, #D4AF37 0%, #F4A300 100%); border-radius: 50%; text-align: center; line-height: 50px; color: #0B1F3F; font-weight: bold; font-size: 24px;">${businessName.charAt(0)}</div>`
                    }
                  </td>
                  <td style="text-align: right; vertical-align: middle;">
                    <div style="color: #D4AF37; font-size: 24px; font-weight: 700;">${documentLabel.toUpperCase()}</div>
                    <div style="color: #ffffff; font-size: 14px; margin-top: 4px;">#${documentNumber}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Greeting -->
          <tr>
            <td style="padding: 30px 30px 20px 30px;">
              <p style="margin: 0 0 16px 0; font-size: 16px; color: #374151; line-height: 1.5;">
                Hello ${document.customer_name || 'Valued Customer'},
              </p>
              <p style="margin: 0; font-size: 15px; color: #6b7280; line-height: 1.5;">
                ${isInvoice 
                  ? 'Please find your invoice details below. Thank you for your business!'
                  : 'Please find your estimate details below. We look forward to working with you!'
                }
              </p>
            </td>
          </tr>

          <!-- Document Info -->
          <tr>
            <td style="padding: 0 30px 20px 30px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="width: 50%; vertical-align: top; padding-right: 15px;">
                    <div style="background-color: #f9fafb; border-radius: 6px; padding: 16px;">
                      <div style="font-size: 12px; color: #6b7280; text-transform: uppercase; margin-bottom: 8px;">Bill To</div>
                      <div style="font-size: 15px; color: #111827; font-weight: 600;">${document.customer_name || ''}</div>
                      ${document.customer_address ? `<div style="font-size: 14px; color: #374151; margin-top: 4px;">${document.customer_address}</div>` : ''}
                      ${document.customer_phone ? `<div style="font-size: 14px; color: #374151; margin-top: 4px;">Phone: ${document.customer_phone}</div>` : ''}
                      ${document.customer_email ? `<div style="font-size: 14px; color: #374151; margin-top: 4px;">${document.customer_email}</div>` : ''}
                    </div>
                  </td>
                  <td style="width: 50%; vertical-align: top; padding-left: 15px;">
                    <div style="background-color: #f9fafb; border-radius: 6px; padding: 16px;">
                      <div style="font-size: 12px; color: #6b7280; text-transform: uppercase; margin-bottom: 8px;">${documentLabel} Details</div>
                      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                        <tr>
                          <td style="font-size: 14px; color: #6b7280; padding: 2px 0;">Date:</td>
                          <td style="font-size: 14px; color: #111827; text-align: right; padding: 2px 0;">${document.date ? format(new Date(document.date), 'MMM d, yyyy') : 'N/A'}</td>
                        </tr>
                        ${isInvoice && document.due_date ? `
                        <tr>
                          <td style="font-size: 14px; color: #6b7280; padding: 2px 0;">Due Date:</td>
                          <td style="font-size: 14px; color: #111827; text-align: right; padding: 2px 0;">${format(new Date(document.due_date), 'MMM d, yyyy')}</td>
                        </tr>
                        ` : ''}
                        ${!isInvoice && document.valid_until ? `
                        <tr>
                          <td style="font-size: 14px; color: #6b7280; padding: 2px 0;">Valid Until:</td>
                          <td style="font-size: 14px; color: #111827; text-align: right; padding: 2px 0;">${format(new Date(document.valid_until), 'MMM d, yyyy')}</td>
                        </tr>
                        ` : ''}
                      </table>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          ${document.job_location && document.job_location !== document.customer_address ? `
          <!-- Job Location -->
          <tr>
            <td style="padding: 0 30px 20px 30px;">
              <div style="background-color: #fef3c7; border-radius: 6px; padding: 12px 16px; border-left: 4px solid #D4AF37;">
                <div style="font-size: 12px; color: #92400e; text-transform: uppercase; margin-bottom: 4px;">Job Location</div>
                <div style="font-size: 14px; color: #78350f;">${document.job_location_name ? `<strong>${document.job_location_name}</strong> - ` : ''}${document.job_location}</div>
              </div>
            </td>
          </tr>
          ` : ''}

          <!-- Line Items -->
          <tr>
            <td style="padding: 0 30px 20px 30px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="border: 1px solid #e5e7eb; border-radius: 6px; overflow: hidden;">
                <tr style="background-color: #0B1F3F;">
                  <td style="padding: 12px 8px; font-size: 12px; color: #ffffff; font-weight: 600; text-transform: uppercase;">Item</td>
                  <td style="padding: 12px 8px; font-size: 12px; color: #ffffff; font-weight: 600; text-transform: uppercase; text-align: center; width: 60px;">Qty</td>
                  <td style="padding: 12px 8px; font-size: 12px; color: #ffffff; font-weight: 600; text-transform: uppercase; text-align: right; width: 90px;">Price</td>
                  <td style="padding: 12px 8px; font-size: 12px; color: #ffffff; font-weight: 600; text-transform: uppercase; text-align: right; width: 90px;">Amount</td>
                </tr>
                ${lineItemsHTML}
              </table>
            </td>
          </tr>

          <!-- Totals -->
          <tr>
            <td style="padding: 0 30px 30px 30px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="width: 50%;"></td>
                  <td style="width: 50%;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                      <tr>
                        <td style="padding: 8px 0; font-size: 14px; color: #6b7280;">Subtotal</td>
                        <td style="padding: 8px 0; font-size: 14px; color: #374151; text-align: right;">${formatCurrency(document.subtotal)}</td>
                      </tr>
                      ${!document.tax_exempt && document.tax_rate > 0 ? `
                      <tr>
                        <td style="padding: 8px 0; font-size: 14px; color: #6b7280;">Tax (${document.tax_rate}%)</td>
                        <td style="padding: 8px 0; font-size: 14px; color: #374151; text-align: right;">${formatCurrency(document.tax_amount)}</td>
                      </tr>
                      ` : ''}
                      ${document.tax_exempt ? `
                      <tr>
                        <td style="padding: 8px 0; font-size: 14px; color: #6b7280;">Tax</td>
                        <td style="padding: 8px 0; font-size: 14px; color: #10b981; text-align: right; font-weight: 600;">EXEMPT</td>
                      </tr>
                      ` : ''}
                      <tr>
                        <td colspan="2" style="padding: 0;"><div style="border-top: 2px solid #e5e7eb; margin: 8px 0;"></div></td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; font-size: 18px; color: #111827; font-weight: 700;">Total</td>
                        <td style="padding: 8px 0; font-size: 18px; color: #111827; text-align: right; font-weight: 700;">${formatCurrency(document.total)}</td>
                      </tr>
                      ${isInvoice && document.amount_paid > 0 ? `
                      <tr>
                        <td style="padding: 8px 0; font-size: 14px; color: #10b981;">Amount Paid</td>
                        <td style="padding: 8px 0; font-size: 14px; color: #10b981; text-align: right;">${formatCurrency(document.amount_paid)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; font-size: 16px; color: #dc2626; font-weight: 700;">Balance Due</td>
                        <td style="padding: 8px 0; font-size: 16px; color: #dc2626; text-align: right; font-weight: 700;">${formatCurrency(balance)}</td>
                      </tr>
                      ` : ''}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          ${document.notes ? `
          <!-- Notes -->
          <tr>
            <td style="padding: 0 30px 30px 30px;">
              <div style="background-color: #f9fafb; border-radius: 6px; padding: 16px; border-left: 4px solid #6b7280;">
                <div style="font-size: 12px; color: #6b7280; text-transform: uppercase; margin-bottom: 8px;">Notes</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.5;">${document.notes}</div>
              </div>
            </td>
          </tr>
          ` : ''}

          ${pdfUrl ? `
          <!-- Download PDF Button -->
          <tr>
            <td style="padding: 0 30px 30px 30px; text-align: center;">
              <a href="${pdfUrl}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #D4AF37 0%, #F4A300 100%); color: #0B1F3F; padding: 14px 32px; font-size: 16px; font-weight: 600; text-decoration: none; border-radius: 6px;">
                📄 Download PDF ${documentLabel}
              </a>
              <p style="margin: 12px 0 0 0; font-size: 12px; color: #9ca3af;">
                <a href="${pdfUrl}" style="color: #6b7280; text-decoration: underline;">${pdfUrl}</a>
              </p>
            </td>
          </tr>
          ` : ''}

          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 24px 30px; border-radius: 0 0 8px 8px; border-top: 1px solid #e5e7eb;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="text-align: center;">
                    <p style="margin: 0 0 8px 0; font-size: 16px; color: #374151; font-weight: 600;">Thank you for your business!</p>
                    <p style="margin: 0 0 16px 0; font-size: 14px; color: #6b7280;">
                      If you have any questions, please don't hesitate to contact us.
                    </p>
                    <div style="font-size: 14px; color: #374151;">
                      <strong>${businessName}</strong><br>
                      ${businessAddress ? `${businessAddress}<br>` : ''}
                      ${businessCityStateZip ? `${businessCityStateZip}<br>` : ''}
                      ${businessPhone ? `Phone: ${businessPhone}<br>` : ''}
                      ${businessEmail ? `Email: ${businessEmail}` : ''}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  return { subject, htmlBody };
}