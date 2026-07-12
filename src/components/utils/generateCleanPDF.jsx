import { jsPDF } from "jspdf";
import { format } from "date-fns";

/**
 * Generates a clean, single-page PDF for invoices or estimates
 * @param {Object} document - Invoice or estimate object
 * @param {Object} appSettings - Company settings with logo, address, etc.
 * @param {String} type - 'invoice' or 'estimate'
 */
export async function generateCleanPDF(document, appSettings, type = 'invoice') {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  let yPos = margin;

  // Helper to format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  // ========== HEADER SECTION ==========
  // Logo on left
  if (appSettings?.invoice_logo) {
    try {
      doc.addImage(appSettings.invoice_logo, 'JPEG', margin, yPos, 70, 70, undefined, 'FAST', 0.7);
    } catch (e) {
      doc.setFillColor(11, 31, 63);
      doc.circle(margin + 35, yPos + 35, 35, 'F');
      doc.setTextColor(212, 175, 55);
      doc.setFontSize(28);
      doc.setFont(undefined, 'bold');
      const initial = (appSettings?.company_name || 'L').charAt(0);
      doc.text(initial, margin + 35, yPos + 44, { align: 'center' });
      doc.setTextColor(0, 0, 0);
    }
  } else {
    doc.setFillColor(11, 31, 63);
    doc.circle(margin + 35, yPos + 35, 35, 'F');
    doc.setTextColor(212, 175, 55);
    doc.setFontSize(28);
    doc.setFont(undefined, 'bold');
    const initial = (appSettings?.company_name || 'L').charAt(0);
    doc.text(initial, margin + 35, yPos + 44, { align: 'center' });
    doc.setTextColor(0, 0, 0);
  }

  // Company info next to logo
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.text(appSettings?.company_name || 'Locksmith Pro', margin + 85, yPos + 8);
  
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  let companyYPos = yPos + 22;
  if (appSettings?.company_address_line_1) {
    doc.text(appSettings.company_address_line_1, margin + 85, companyYPos);
    companyYPos += 14;
  }
  if (appSettings?.company_city_state_zip) {
    doc.text(appSettings.company_city_state_zip, margin + 85, companyYPos);
    companyYPos += 14;
  }
  if (appSettings?.company_phone) {
    doc.text(`Phone: ${appSettings.company_phone}`, margin + 85, companyYPos);
    companyYPos += 14;
  }
  if (appSettings?.company_email) {
    doc.text(`Email: ${appSettings.company_email}`, margin + 85, companyYPos);
  }

  // Document title and metadata on right
  const rightX = pageWidth - margin;
  doc.setFontSize(24);
  doc.setFont(undefined, 'bold');
  doc.text(type.toUpperCase(), rightX, yPos + 10, { align: 'right' });

  doc.setFontSize(11);
  doc.setFont(undefined, 'normal');
  let metaYPos = yPos + 30;
  
  const docNumber = type === 'invoice' ? document.invoice_number : document.quote_number;
  doc.text(`${type === 'invoice' ? 'Invoice' : 'Estimate'} #: ${docNumber || 'N/A'}`, rightX, metaYPos, { align: 'right' });
  metaYPos += 16;
  
  if (document.date) {
    doc.text(`Date: ${format(new Date(document.date), 'MM/dd/yyyy')}`, rightX, metaYPos, { align: 'right' });
    metaYPos += 16;
  }
  
  if (type === 'invoice' && document.due_date) {
    doc.text(`Due: ${format(new Date(document.due_date), 'MM/dd/yyyy')}`, rightX, metaYPos, { align: 'right' });
    metaYPos += 16;
  }
  
  if (type === 'estimate' && document.valid_until) {
    doc.text(`Valid Until: ${format(new Date(document.valid_until), 'MM/dd/yyyy')}`, rightX, metaYPos, { align: 'right' });
  }

  yPos += 85;

  // ========== CUSTOMER & JOB LOCATION ==========
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  
  doc.text('Bill To:', margin, yPos);
  doc.text('Job Location:', pageWidth / 2 + 10, yPos);
  
  yPos += 16;
  doc.setFont(undefined, 'normal');
  doc.setFontSize(11);
  
  // Customer details (left column)
  let customerYPos = yPos;
  if (document.customer_name) {
    doc.setFont(undefined, 'bold');
    doc.text(document.customer_name, margin, customerYPos);
    doc.setFont(undefined, 'normal');
    customerYPos += 15;
  }
  if (document.customer_address) {
    const addressLines = doc.splitTextToSize(document.customer_address, 220);
    doc.text(addressLines, margin, customerYPos);
    customerYPos += addressLines.length * 15;
  }
  if (document.customer_phone) {
    doc.text(`Phone: ${document.customer_phone}`, margin, customerYPos);
    customerYPos += 15;
  }
  if (document.customer_email) {
    doc.text(`Email: ${document.customer_email}`, margin, customerYPos);
    customerYPos += 15;
  }

  // Job location (right column)
  let locationYPos = yPos;
  if (document.job_location_name) {
    doc.setFont(undefined, 'bold');
    doc.text(document.job_location_name, pageWidth / 2 + 10, locationYPos);
    doc.setFont(undefined, 'normal');
    locationYPos += 15;
  }
  if (document.job_location) {
    const locationLines = doc.splitTextToSize(document.job_location, 220);
    doc.text(locationLines, pageWidth / 2 + 10, locationYPos);
    locationYPos += locationLines.length * 15;
  } else if (document.customer_address) {
    const addressLines = doc.splitTextToSize(document.customer_address, 220);
    doc.text(addressLines, pageWidth / 2 + 10, locationYPos);
    locationYPos += addressLines.length * 15;
  }

  yPos = Math.max(customerYPos, locationYPos) + 12;

  // ========== LINE ITEMS TABLE ==========
  const items = document.items || [];
  const tableX = margin;
  const tableWidth = pageWidth - margin * 2;
  
  // Column widths - percentage-based for proper alignment
  // #: 5%, Description: 55%, Qty: 10%, Unit Price: 15%, Amount: 15%
  const colWidths = {
    num: Math.round(tableWidth * 0.05),        // ~27pt
    itemDesc: Math.round(tableWidth * 0.55),   // ~297pt
    qty: Math.round(tableWidth * 0.10),        // ~54pt
    price: Math.round(tableWidth * 0.15),      // ~81pt
    amount: Math.round(tableWidth * 0.15)      // ~81pt
  };

  // Draw table header
  const headerRowHeight = 28;
  doc.setFillColor(229, 231, 235);
  doc.rect(tableX, yPos, tableWidth, headerRowHeight, 'F');
  doc.setDrawColor(156, 163, 175);
  doc.rect(tableX, yPos, tableWidth, headerRowHeight, 'S');

  doc.setFontSize(10);
  doc.setFont(undefined, 'bold');
  let colX = tableX;
  doc.text('#', colX + colWidths.num / 2, yPos + 18, { align: 'center' });
  colX += colWidths.num;
  doc.text('Item / Description', colX + 8, yPos + 18);
  colX += colWidths.itemDesc;
  doc.text('Qty', colX + colWidths.qty / 2, yPos + 18, { align: 'center' });
  colX += colWidths.qty;
  doc.text('Unit Price', colX + colWidths.price - 8, yPos + 18, { align: 'right' });
  colX += colWidths.price;
  doc.text('Amount', colX + colWidths.amount - 8, yPos + 18, { align: 'right' });

  yPos += headerRowHeight;

  // Draw table rows with proper text wrapping
  const cellPadding = 8;
  const lineHeight = 13; // ~1.3 line height for 10pt font
  const minRowHeight = 24;

  doc.setFont(undefined, 'normal');
  items.forEach((item, index) => {
    const itemName = item.product_name || 'N/A';
    const itemDesc = item.description || '';
    
    // Calculate wrapped text for item name and description
    doc.setFontSize(10);
    const maxDescWidth = colWidths.itemDesc - (cellPadding * 2);
    const nameLines = doc.splitTextToSize(itemName, maxDescWidth);
    const descLines = itemDesc ? doc.splitTextToSize(itemDesc, maxDescWidth) : [];
    
    // Calculate row height based on content
    const nameHeight = nameLines.length * lineHeight;
    const descHeight = descLines.length * (lineHeight - 2); // Slightly tighter for description
    const contentHeight = nameHeight + (descLines.length > 0 ? descHeight + 4 : 0); // 4pt gap between name and desc
    const rowHeight = Math.max(minRowHeight, contentHeight + (cellPadding * 2));

    // Alternate row colors
    if (index % 2 === 0) {
      doc.setFillColor(249, 250, 251);
      doc.rect(tableX, yPos, tableWidth, rowHeight, 'F');
    }

    // Draw row border
    doc.setDrawColor(229, 231, 235);
    doc.rect(tableX, yPos, tableWidth, rowHeight, 'S');

    // Calculate vertical center for single-line columns
    const verticalCenter = yPos + (rowHeight / 2) + 4;

    // Draw cell content
    colX = tableX;

    // Row number (vertically centered)
    doc.setFont(undefined, 'normal');
    doc.setFontSize(10);
    doc.text((index + 1).toString(), colX + colWidths.num / 2, verticalCenter, { align: 'center' });
    colX += colWidths.num;

    // Item name (bold, wrapped) and description (normal, smaller, wrapped)
    let textYPos = yPos + cellPadding + lineHeight - 3;
    
    doc.setFont(undefined, 'bold');
    doc.setFontSize(10);
    nameLines.forEach((line, lineIdx) => {
      doc.text(line, colX + cellPadding, textYPos);
      textYPos += lineHeight;
    });

    if (descLines.length > 0) {
      textYPos += 2; // Small gap between name and description
      doc.setFont(undefined, 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      descLines.forEach((line) => {
        doc.text(line, colX + cellPadding, textYPos);
        textYPos += (lineHeight - 2);
      });
      doc.setTextColor(0, 0, 0);
    }
    colX += colWidths.itemDesc;

    // Quantity (vertically centered)
    doc.setFont(undefined, 'normal');
    doc.setFontSize(10);
    doc.text((item.quantity || 0).toString(), colX + colWidths.qty / 2, verticalCenter, { align: 'center' });
    colX += colWidths.qty;

    // Unit price (vertically centered)
    doc.text(formatCurrency(item.unit_price), colX + colWidths.price - cellPadding, verticalCenter, { align: 'right' });
    colX += colWidths.price;

    // Total amount (bold, vertically centered)
    doc.setFont(undefined, 'bold');
    doc.text(formatCurrency(item.total), colX + colWidths.amount - cellPadding, verticalCenter, { align: 'right' });
    doc.setFont(undefined, 'normal');

    yPos += rowHeight;
  });
  
  yPos += 12;

  // ========== TOTALS SECTION ==========
  const totalsX = pageWidth - margin - 220;
  const totalsWidth = 220;
  const totalsRowHeight = 26;

  // Subtotal
  doc.setFillColor(229, 231, 235);
  doc.rect(totalsX, yPos, totalsWidth / 2, totalsRowHeight, 'F');
  doc.setFont(undefined, 'bold');
  doc.setFontSize(12);
  doc.text('Subtotal', totalsX + totalsWidth / 2 - 8, yPos + 17, { align: 'right' });
  
  doc.setFillColor(255, 255, 255);
  doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalsRowHeight, 'FD');
  doc.setFont(undefined, 'normal');
  doc.text(formatCurrency(document.subtotal), totalsX + totalsWidth - 8, yPos + 17, { align: 'right' });
  
  yPos += totalsRowHeight;

  // Tax or Tax Exempt
  if (!document.tax_exempt && document.tax_rate > 0) {
    doc.setFillColor(229, 231, 235);
    doc.rect(totalsX, yPos, totalsWidth / 2, totalsRowHeight, 'F');
    doc.setFont(undefined, 'bold');
    doc.text(`Tax (${document.tax_rate}%)`, totalsX + totalsWidth / 2 - 8, yPos + 17, { align: 'right' });
    
    doc.setFillColor(255, 255, 255);
    doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalsRowHeight, 'FD');
    doc.setFont(undefined, 'normal');
    doc.text(formatCurrency(document.tax_amount), totalsX + totalsWidth - 8, yPos + 17, { align: 'right' });
    
    yPos += totalsRowHeight;
  } else if (document.tax_exempt) {
    doc.setFillColor(229, 231, 235);
    doc.rect(totalsX, yPos, totalsWidth / 2, totalsRowHeight, 'F');
    doc.setFont(undefined, 'bold');
    doc.text('Tax', totalsX + totalsWidth / 2 - 8, yPos + 17, { align: 'right' });
    
    doc.setFillColor(255, 255, 255);
    doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalsRowHeight, 'FD');
    doc.setFont(undefined, 'bold');
    doc.setTextColor(16, 185, 129);
    doc.text('EXEMPT', totalsX + totalsWidth - 8, yPos + 17, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    
    yPos += totalsRowHeight;
  }

  // Total
  const totalRowHeight = 30;
  doc.setFillColor(209, 213, 219);
  doc.rect(totalsX, yPos, totalsWidth / 2, totalRowHeight, 'F');
  doc.setFont(undefined, 'bold');
  doc.setFontSize(14);
  doc.text('Total', totalsX + totalsWidth / 2 - 8, yPos + 20, { align: 'right' });
  
  doc.setFillColor(243, 244, 246);
  doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalRowHeight, 'FD');
  doc.text(formatCurrency(document.total), totalsX + totalsWidth - 8, yPos + 20, { align: 'right' });
  
  yPos += totalRowHeight;

  // If invoice with payments
  if (type === 'invoice' && document.amount_paid > 0) {
    yPos += 4;
    
    // Amount Paid
    doc.setFillColor(229, 231, 235);
    doc.rect(totalsX, yPos, totalsWidth / 2, totalsRowHeight, 'F');
    doc.setFontSize(12);
    doc.text('Paid', totalsX + totalsWidth / 2 - 8, yPos + 17, { align: 'right' });
    
    doc.setFillColor(255, 255, 255);
    doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalsRowHeight, 'FD');
    doc.setTextColor(16, 185, 129);
    doc.text(formatCurrency(document.amount_paid), totalsX + totalsWidth - 8, yPos + 17, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    
    yPos += totalsRowHeight;

    // Balance Due
    const balance = document.total - document.amount_paid;
    doc.setFillColor(209, 213, 219);
    doc.rect(totalsX, yPos, totalsWidth / 2, totalRowHeight, 'F');
    doc.setFontSize(14);
    doc.text('Balance', totalsX + totalsWidth / 2 - 8, yPos + 20, { align: 'right' });
    
    doc.setFillColor(254, 243, 199);
    doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalRowHeight, 'FD');
    doc.setTextColor(220, 38, 38);
    doc.text(formatCurrency(balance), totalsX + totalsWidth - 8, yPos + 20, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    
    yPos += totalRowHeight;
  }

  // ========== NOTES SECTION ==========
  if (document.notes) {
    yPos += 12;
    doc.setFillColor(249, 250, 251);
    doc.setDrawColor(209, 213, 219);
    doc.roundedRect(margin, yPos, pageWidth - margin * 2, 50, 3, 3, 'FD');
    
    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.text('Notes:', margin + 10, yPos + 16);
    
    doc.setFont(undefined, 'normal');
    doc.setFontSize(10);
    const notesLines = doc.splitTextToSize(document.notes, pageWidth - margin * 2 - 20);
    doc.text(notesLines, margin + 10, yPos + 32);
    
    yPos += 55;
  }

  // ========== FOOTER ==========
  yPos = pageHeight - 55;
  doc.setDrawColor(209, 213, 219);
  doc.line(margin, yPos, pageWidth - margin, yPos);
  
  yPos += 14;
  doc.setFontSize(11);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(107, 114, 128);
  doc.text('Thank you for your business!', pageWidth / 2, yPos, { align: 'center' });
  
  yPos += 16;
  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  doc.text(
    `If you have any questions, please contact us at ${appSettings?.company_phone || '(555) 123-4567'}`,
    pageWidth / 2,
    yPos,
    { align: 'center' }
  );

  // ========== SAVE PDF ==========
  const filename = type === 'invoice' 
    ? `Invoice_${document.invoice_number || 'draft'}.pdf`
    : `Estimate_${document.quote_number || 'draft'}.pdf`;
  
  doc.save(filename);
}

/**
 * Opens a PDF in a new browser tab for viewing
 * @param {Object} document - Invoice or estimate object
 * @param {Object} appSettings - Company settings with logo, address, etc.
 * @param {String} type - 'invoice' or 'estimate'
 */
export async function openPDFInNewTab(document, appSettings, type = 'invoice') {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  let yPos = margin;

  // Helper to format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  // ========== HEADER SECTION ==========
  if (appSettings?.invoice_logo) {
    try {
      doc.addImage(appSettings.invoice_logo, 'JPEG', margin, yPos, 70, 70, undefined, 'FAST', 0.7);
    } catch (e) {
      doc.setFillColor(11, 31, 63);
      doc.circle(margin + 35, yPos + 35, 35, 'F');
      doc.setTextColor(212, 175, 55);
      doc.setFontSize(28);
      doc.setFont(undefined, 'bold');
      const initial = (appSettings?.company_name || 'L').charAt(0);
      doc.text(initial, margin + 35, yPos + 44, { align: 'center' });
      doc.setTextColor(0, 0, 0);
    }
  } else {
    doc.setFillColor(11, 31, 63);
    doc.circle(margin + 35, yPos + 35, 35, 'F');
    doc.setTextColor(212, 175, 55);
    doc.setFontSize(28);
    doc.setFont(undefined, 'bold');
    const initial = (appSettings?.company_name || 'L').charAt(0);
    doc.text(initial, margin + 35, yPos + 44, { align: 'center' });
    doc.setTextColor(0, 0, 0);
  }

  // Company info next to logo
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.text(appSettings?.company_name || 'Locksmith Pro', margin + 85, yPos + 8);
  
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  let companyYPos = yPos + 22;
  if (appSettings?.company_address_line_1) {
    doc.text(appSettings.company_address_line_1, margin + 85, companyYPos);
    companyYPos += 14;
  }
  if (appSettings?.company_city_state_zip) {
    doc.text(appSettings.company_city_state_zip, margin + 85, companyYPos);
    companyYPos += 14;
  }
  if (appSettings?.company_phone) {
    doc.text(`Phone: ${appSettings.company_phone}`, margin + 85, companyYPos);
    companyYPos += 14;
  }
  if (appSettings?.company_email) {
    doc.text(`Email: ${appSettings.company_email}`, margin + 85, companyYPos);
  }

  // Document title and metadata on right
  const rightX = pageWidth - margin;
  doc.setFontSize(24);
  doc.setFont(undefined, 'bold');
  doc.text(type.toUpperCase(), rightX, yPos + 10, { align: 'right' });

  doc.setFontSize(11);
  doc.setFont(undefined, 'normal');
  let metaYPos = yPos + 30;
  
  const docNumber = type === 'invoice' ? document.invoice_number : document.quote_number;
  doc.text(`${type === 'invoice' ? 'Invoice' : 'Estimate'} #: ${docNumber || 'N/A'}`, rightX, metaYPos, { align: 'right' });
  metaYPos += 16;
  
  if (document.date) {
    doc.text(`Date: ${format(new Date(document.date), 'MM/dd/yyyy')}`, rightX, metaYPos, { align: 'right' });
    metaYPos += 16;
  }
  
  if (type === 'invoice' && document.due_date) {
    doc.text(`Due: ${format(new Date(document.due_date), 'MM/dd/yyyy')}`, rightX, metaYPos, { align: 'right' });
    metaYPos += 16;
  }
  
  if (type === 'estimate' && document.valid_until) {
    doc.text(`Valid Until: ${format(new Date(document.valid_until), 'MM/dd/yyyy')}`, rightX, metaYPos, { align: 'right' });
  }

  yPos += 85;

  // ========== CUSTOMER & JOB LOCATION ==========
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Bill To:', margin, yPos);
  doc.text('Job Location:', pageWidth / 2 + 10, yPos);
  
  yPos += 16;
  doc.setFont(undefined, 'normal');
  doc.setFontSize(11);
  
  let customerYPos = yPos;
  if (document.customer_name) {
    doc.setFont(undefined, 'bold');
    doc.text(document.customer_name, margin, customerYPos);
    doc.setFont(undefined, 'normal');
    customerYPos += 15;
  }
  if (document.customer_address) {
    const addressLines = doc.splitTextToSize(document.customer_address, 220);
    doc.text(addressLines, margin, customerYPos);
    customerYPos += addressLines.length * 15;
  }
  if (document.customer_phone) {
    doc.text(`Phone: ${document.customer_phone}`, margin, customerYPos);
    customerYPos += 15;
  }
  if (document.customer_email) {
    doc.text(`Email: ${document.customer_email}`, margin, customerYPos);
    customerYPos += 15;
  }

  let locationYPos = yPos;
  if (document.job_location_name) {
    doc.setFont(undefined, 'bold');
    doc.text(document.job_location_name, pageWidth / 2 + 10, locationYPos);
    doc.setFont(undefined, 'normal');
    locationYPos += 15;
  }
  if (document.job_location) {
    const locationLines = doc.splitTextToSize(document.job_location, 220);
    doc.text(locationLines, pageWidth / 2 + 10, locationYPos);
    locationYPos += locationLines.length * 15;
  } else if (document.customer_address) {
    const addressLines = doc.splitTextToSize(document.customer_address, 220);
    doc.text(addressLines, pageWidth / 2 + 10, locationYPos);
    locationYPos += addressLines.length * 15;
  }

  yPos = Math.max(customerYPos, locationYPos) + 12;

  // ========== LINE ITEMS TABLE ==========
  const items = document.items || [];
  const tableX = margin;
  const tableWidth = pageWidth - margin * 2;
  
  // Column widths - percentage-based for proper alignment
  const colWidths = {
    num: Math.round(tableWidth * 0.05),
    itemDesc: Math.round(tableWidth * 0.55),
    qty: Math.round(tableWidth * 0.10),
    price: Math.round(tableWidth * 0.15),
    amount: Math.round(tableWidth * 0.15)
  };

  const headerRowHeight = 28;
  doc.setFillColor(229, 231, 235);
  doc.rect(tableX, yPos, tableWidth, headerRowHeight, 'F');
  doc.setDrawColor(156, 163, 175);
  doc.rect(tableX, yPos, tableWidth, headerRowHeight, 'S');

  doc.setFontSize(10);
  doc.setFont(undefined, 'bold');
  let colX = tableX;
  doc.text('#', colX + colWidths.num / 2, yPos + 18, { align: 'center' });
  colX += colWidths.num;
  doc.text('Item / Description', colX + 8, yPos + 18);
  colX += colWidths.itemDesc;
  doc.text('Qty', colX + colWidths.qty / 2, yPos + 18, { align: 'center' });
  colX += colWidths.qty;
  doc.text('Unit Price', colX + colWidths.price - 8, yPos + 18, { align: 'right' });
  colX += colWidths.price;
  doc.text('Amount', colX + colWidths.amount - 8, yPos + 18, { align: 'right' });

  yPos += headerRowHeight;

  // Draw table rows with proper text wrapping
  const cellPadding = 8;
  const lineHeight = 13;
  const minRowHeight = 24;

  doc.setFont(undefined, 'normal');
  items.forEach((item, index) => {
    const itemName = item.product_name || 'N/A';
    const itemDesc = item.description || '';
    
    doc.setFontSize(10);
    const maxDescWidth = colWidths.itemDesc - (cellPadding * 2);
    const nameLines = doc.splitTextToSize(itemName, maxDescWidth);
    const descLines = itemDesc ? doc.splitTextToSize(itemDesc, maxDescWidth) : [];
    
    const nameHeight = nameLines.length * lineHeight;
    const descHeight = descLines.length * (lineHeight - 2);
    const contentHeight = nameHeight + (descLines.length > 0 ? descHeight + 4 : 0);
    const rowHeight = Math.max(minRowHeight, contentHeight + (cellPadding * 2));

    if (index % 2 === 0) {
      doc.setFillColor(249, 250, 251);
      doc.rect(tableX, yPos, tableWidth, rowHeight, 'F');
    }

    doc.setDrawColor(229, 231, 235);
    doc.rect(tableX, yPos, tableWidth, rowHeight, 'S');

    const verticalCenter = yPos + (rowHeight / 2) + 4;

    colX = tableX;
    doc.setFont(undefined, 'normal');
    doc.setFontSize(10);
    doc.text((index + 1).toString(), colX + colWidths.num / 2, verticalCenter, { align: 'center' });
    colX += colWidths.num;

    let textYPos = yPos + cellPadding + lineHeight - 3;
    
    doc.setFont(undefined, 'bold');
    doc.setFontSize(10);
    nameLines.forEach((line) => {
      doc.text(line, colX + cellPadding, textYPos);
      textYPos += lineHeight;
    });

    if (descLines.length > 0) {
      textYPos += 2;
      doc.setFont(undefined, 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      descLines.forEach((line) => {
        doc.text(line, colX + cellPadding, textYPos);
        textYPos += (lineHeight - 2);
      });
      doc.setTextColor(0, 0, 0);
    }
    colX += colWidths.itemDesc;

    doc.setFont(undefined, 'normal');
    doc.setFontSize(10);
    doc.text((item.quantity || 0).toString(), colX + colWidths.qty / 2, verticalCenter, { align: 'center' });
    colX += colWidths.qty;

    doc.text(formatCurrency(item.unit_price), colX + colWidths.price - cellPadding, verticalCenter, { align: 'right' });
    colX += colWidths.price;

    doc.setFont(undefined, 'bold');
    doc.text(formatCurrency(item.total), colX + colWidths.amount - cellPadding, verticalCenter, { align: 'right' });
    doc.setFont(undefined, 'normal');

    yPos += rowHeight;
  });
  
  yPos += 12;

  // ========== TOTALS SECTION ==========
  const totalsX = pageWidth - margin - 220;
  const totalsWidth = 220;
  const totalsRowHeight = 26;

  doc.setFillColor(229, 231, 235);
  doc.rect(totalsX, yPos, totalsWidth / 2, totalsRowHeight, 'F');
  doc.setFont(undefined, 'bold');
  doc.setFontSize(12);
  doc.text('Subtotal', totalsX + totalsWidth / 2 - 8, yPos + 17, { align: 'right' });
  
  doc.setFillColor(255, 255, 255);
  doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalsRowHeight, 'FD');
  doc.setFont(undefined, 'normal');
  doc.text(formatCurrency(document.subtotal), totalsX + totalsWidth - 8, yPos + 17, { align: 'right' });
  
  yPos += totalsRowHeight;

  if (!document.tax_exempt && document.tax_rate > 0) {
    doc.setFillColor(229, 231, 235);
    doc.rect(totalsX, yPos, totalsWidth / 2, totalsRowHeight, 'F');
    doc.setFont(undefined, 'bold');
    doc.text(`Tax (${document.tax_rate}%)`, totalsX + totalsWidth / 2 - 8, yPos + 17, { align: 'right' });
    
    doc.setFillColor(255, 255, 255);
    doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalsRowHeight, 'FD');
    doc.setFont(undefined, 'normal');
    doc.text(formatCurrency(document.tax_amount), totalsX + totalsWidth - 8, yPos + 17, { align: 'right' });
    
    yPos += totalsRowHeight;
  } else if (document.tax_exempt) {
    doc.setFillColor(229, 231, 235);
    doc.rect(totalsX, yPos, totalsWidth / 2, totalsRowHeight, 'F');
    doc.setFont(undefined, 'bold');
    doc.text('Tax', totalsX + totalsWidth / 2 - 8, yPos + 17, { align: 'right' });
    
    doc.setFillColor(255, 255, 255);
    doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalsRowHeight, 'FD');
    doc.setFont(undefined, 'bold');
    doc.setTextColor(16, 185, 129);
    doc.text('EXEMPT', totalsX + totalsWidth - 8, yPos + 17, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    
    yPos += totalsRowHeight;
  }

  const totalRowHeight = 30;
  doc.setFillColor(209, 213, 219);
  doc.rect(totalsX, yPos, totalsWidth / 2, totalRowHeight, 'F');
  doc.setFont(undefined, 'bold');
  doc.setFontSize(14);
  doc.text('Total', totalsX + totalsWidth / 2 - 8, yPos + 20, { align: 'right' });
  
  doc.setFillColor(243, 244, 246);
  doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalRowHeight, 'FD');
  doc.text(formatCurrency(document.total), totalsX + totalsWidth - 8, yPos + 20, { align: 'right' });
  
  yPos += totalRowHeight;

  if (type === 'invoice' && document.amount_paid > 0) {
    yPos += 4;
    
    doc.setFillColor(229, 231, 235);
    doc.rect(totalsX, yPos, totalsWidth / 2, totalsRowHeight, 'F');
    doc.setFontSize(12);
    doc.text('Paid', totalsX + totalsWidth / 2 - 8, yPos + 17, { align: 'right' });
    
    doc.setFillColor(255, 255, 255);
    doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalsRowHeight, 'FD');
    doc.setTextColor(16, 185, 129);
    doc.text(formatCurrency(document.amount_paid), totalsX + totalsWidth - 8, yPos + 17, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    
    yPos += totalsRowHeight;

    const balance = document.total - document.amount_paid;
    doc.setFillColor(209, 213, 219);
    doc.rect(totalsX, yPos, totalsWidth / 2, totalRowHeight, 'F');
    doc.setFontSize(14);
    doc.text('Balance', totalsX + totalsWidth / 2 - 8, yPos + 20, { align: 'right' });
    
    doc.setFillColor(254, 243, 199);
    doc.rect(totalsX + totalsWidth / 2, yPos, totalsWidth / 2, totalRowHeight, 'FD');
    doc.setTextColor(220, 38, 38);
    doc.text(formatCurrency(balance), totalsX + totalsWidth - 8, yPos + 20, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    
    yPos += totalRowHeight;
  }

  // ========== NOTES SECTION ==========
  if (document.notes) {
    yPos += 12;
    doc.setFillColor(249, 250, 251);
    doc.setDrawColor(209, 213, 219);
    doc.roundedRect(margin, yPos, pageWidth - margin * 2, 50, 3, 3, 'FD');
    
    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.text('Notes:', margin + 10, yPos + 16);
    
    doc.setFont(undefined, 'normal');
    doc.setFontSize(10);
    const notesLines = doc.splitTextToSize(document.notes, pageWidth - margin * 2 - 20);
    doc.text(notesLines, margin + 10, yPos + 32);
    
    yPos += 55;
  }

  // ========== FOOTER ==========
  yPos = pageHeight - 55;
  doc.setDrawColor(209, 213, 219);
  doc.line(margin, yPos, pageWidth - margin, yPos);
  
  yPos += 14;
  doc.setFontSize(11);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(107, 114, 128);
  doc.text('Thank you for your business!', pageWidth / 2, yPos, { align: 'center' });
  
  yPos += 16;
  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  doc.text(
    `If you have any questions, please contact us at ${appSettings?.company_phone || '(555) 123-4567'}`,
    pageWidth / 2,
    yPos,
    { align: 'center' }
  );

  // ========== OPEN IN NEW TAB ==========
  const pdfBlob = doc.output('blob');
  const pdfUrl = URL.createObjectURL(pdfBlob);
  window.open(pdfUrl, '_blank');
}