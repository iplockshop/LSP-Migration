import React, { useState, useEffect, useMemo, useCallback } from "react";
import { api } from "@/api/apiClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Eye, Edit2, DollarSign, MoreHorizontal, Download, Mail, X, Send, ExternalLink } from "lucide-react";
import { format, startOfDay, startOfWeek, startOfMonth, startOfQuarter, startOfYear, isAfter } from "date-fns";
import InvoiceForm from "../components/invoices/InvoiceForm";
import InvoicePDF from "../components/invoices/InvoicePDF";
import PaymentDialog from "../components/invoices/PaymentDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { TableCell, TableRow } from "@/components/ui/table";
import { useAppContext } from "@/components/shared/contexts/AppContext";
import DesktopModalWrapper from "../components/ui/DesktopModalWrapper";
import { jsPDF } from "jspdf";
import { format as formatDate } from "date-fns";
import { generateCleanPDF, openPDFInNewTab } from "../components/utils/generateCleanPDF";
import { generateEmailHTML } from "../components/utils/generateEmailHTML";
import EmailClientModal from "../components/shared/ui/EmailClientModal";
import { updateCurrentQuarterTax } from "../components/utils/salesTaxTracker";
import DocumentListToolbar from "../components/shared/ui/DocumentListToolbar";
import { MobilePageContainer, MobileCard } from "../components/shared/ui/MobilePageContainer";
import SortableTableHeader from "../components/shared/ui/SortableTableHeader";
import StatusDot from "../components/shared/ui/StatusDot";
import PersistentModal from "../components/shared/ui/PersistentModal";
import DocumentPreview from "../components/shared/ui/DocumentPreview";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Invoices() {
  const [showForm, setShowForm] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [sortDirection, setSortDirection] = useState('desc');
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [pdfReady, setPdfReady] = useState(false);
  const [shareLink, setShareLink] = useState(null);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailFallbackInvoice, setEmailFallbackInvoice] = useState(null);
  const [preferredEmailMethod, setPreferredEmailMethod] = useState(() => {
    return localStorage.getItem('preferredEmailMethod') || null;
  });
  const [emailClientModalInvoice, setEmailClientModalInvoice] = useState(null);

  const queryClient = useQueryClient();

  const { pendingInvoiceData, setPendingInvoiceData } = useAppContext();

  const [urlProcessed, setUrlProcessed] = useState(false);

  // Clear URL parameters helper
  const clearUrlParams = () => {
    window.history.replaceState({}, '', window.location.pathname);
  };

  // Parse URL params once
  const urlParams = new URLSearchParams(window.location.search);
  const invoiceIdFromUrl = urlParams.get('id');
  const actionFromUrl = urlParams.get('action');
  const customerIdFromUrl = urlParams.get('customerId');
  
  // Sync with desktop search from URL
  useEffect(() => {
    const urlSearch = urlParams.get('search');
    if (urlSearch && !invoiceIdFromUrl && !actionFromUrl) {
      setSearchTerm(urlSearch);
    }
    
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const search = params.get('search') || '';
      if (!invoiceIdFromUrl && !actionFromUrl) {
        setSearchTerm(search);
      }
    };
    
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [invoiceIdFromUrl, actionFromUrl]);

  const { data: invoices, isLoading } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => api.get("/invoices?sort=-date"),
    initialData: [],
  });

  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: () => api.get("/customers").then(data => Array.isArray(data) ? data : []),
    initialData: [],
  });

  const { data: appSettings } = useQuery({
    queryKey: ['app-settings'],
    queryFn: async () => {
      const results = await api.get("/app-settings");
      return results.length > 0 ? results[0] : null;
    },
  });

  useEffect(() => {
    // Only process URL params once to prevent re-opening after close
    if (urlProcessed) return;

    if (pendingInvoiceData && actionFromUrl === 'new') {
      setEditingInvoice(pendingInvoiceData);
      setShowForm(true);
      setPendingInvoiceData(null);
      setUrlProcessed(true);
      return;
    }

    if (invoiceIdFromUrl && invoices.length > 0) {
      const invoice = invoices.find(inv => inv.id === invoiceIdFromUrl);
      if (invoice) {
        if (actionFromUrl === 'edit') {
          handleEdit(invoice);
        } else {
          handlePreviewInvoice(invoice);
        }
        setUrlProcessed(true);
      }
    }
    
    if (actionFromUrl === 'new' && customerIdFromUrl && customers.length > 0) {
      const customer = customers.find(c => c.id === customerIdFromUrl);
      if (customer) {
        setEditingInvoice({
          customer_id: customer.id,
          customer_name: customer.payee || `${customer.first_name || ''} ${customer.last_name || ''}`.trim(),
          customer_email: customer.email,
          customer_phone: customer.work_phone || customer.mobile_phone,
          customer_address: [customer.street, customer.city, customer.state, customer.zip].filter(Boolean).join(', ')
        });
        setShowForm(true);
        setUrlProcessed(true);
      }
    }
  }, [invoiceIdFromUrl, actionFromUrl, customerIdFromUrl, invoices, customers, pendingInvoiceData, setPendingInvoiceData, urlProcessed]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePreviewInvoice = useCallback(async (invoice) => {
    if (!invoice?.id) {
      setPreviewInvoice(invoice);
      return;
    }
    // If the object already contains full details (line items + customer), use it directly.
    if (Array.isArray(invoice.items) && invoice.customer_id) {
      setPreviewInvoice(invoice);
      return;
    }
    try {
      const fullInvoice = await api.get(`/invoices/${invoice.id}`);
      setPreviewInvoice(fullInvoice?.data || fullInvoice);
    } catch (err) {
      console.error("Failed to fetch full invoice:", err);
      setPreviewInvoice(invoice);
    }
  }, []);

  useEffect(() => {
    if (previewInvoice && appSettings) {
      setTimeout(() => setPdfReady(true), 100);
    } else {
      setPdfReady(false);
    }
  }, [previewInvoice, appSettings]);

const createMutation = useMutation({
  mutationFn: async (data) => {
    // Create invoice - backend handles invoice number generation
    return await api.post("/invoices", data);
  },
  onSuccess: (invoice) => {
    queryClient.invalidateQueries({ queryKey: ["invoices"] });
    setShowForm(false);

    if (!invoice.tax_exempt && invoice.tax_amount > 0) {
      updateCurrentQuarterTax().catch(console.error);
    }
  },
});


const updateMutation = useMutation({
  mutationFn: ({ id, data }) => api.put(`/invoices/${id}`, data),
  onSuccess: (invoice) => {
    queryClient.invalidateQueries({ queryKey: ['invoices'] });
    setShowForm(false);
    setEditingInvoice(null);
    
    // Update quarterly sales tax in background
    updateCurrentQuarterTax().catch(console.error);
  },
});

  const recordPaymentMutation = useMutation({
    mutationFn: async ({ invoiceId, paymentData }) => {
      const invoice = invoices.find(inv => inv.id === invoiceId);
      const existingPayments = invoice.payments || [];
      const newPayment = {
        ...paymentData,
        date: paymentData.date || new Date().toISOString().split('T')[0]
      };
      
      const updatedPayments = [...existingPayments, newPayment];
      const totalPaid = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
      
      // Auto-update status based on payment
      let updatedStatus = invoice.status;
      if (totalPaid >= invoice.total) {
        updatedStatus = 'paid';
      } else if (totalPaid > 0 && totalPaid < invoice.total) {
        updatedStatus = 'partially_paid';
      }
      
      return api.put(`/invoices/${invoiceId}`, {
        payments: updatedPayments,
        amount_paid: totalPaid,
        status: updatedStatus,
        payment_date: updatedStatus === 'paid' ? paymentData.date : invoice.payment_date
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      setPaymentInvoice(null);
      
      // Update quarterly sales tax in background (payment recorded)
      updateCurrentQuarterTax().catch(console.error);
    },
  });

  const handleSubmit = async (data) => {
    if (editingInvoice && editingInvoice.id) {
      return await updateMutation.mutateAsync({ id: editingInvoice.id, data });
    } else {
      return await createMutation.mutateAsync(data);
    }
  };

  const handleEdit = useCallback(async (invoice) => {
    if (!invoice?.id) {
      setEditingInvoice(invoice);
      setShowForm(true);
      return;
    }
    // If the object already contains full details (line items + customer), use it directly.
    if (Array.isArray(invoice.items) && invoice.customer_id) {
      setEditingInvoice(invoice);
      setShowForm(true);
      return;
    }
    try {
      const fullInvoice = await api.get(`/invoices/${invoice.id}`);
      setEditingInvoice(fullInvoice?.data || fullInvoice);
    } catch (err) {
      console.error("Failed to fetch full invoice for edit:", err);
      setEditingInvoice(invoice);
    }
    setShowForm(true);
  }, []);

  const handleRecordPayment = (paymentData) => {
    recordPaymentMutation.mutate({
      invoiceId: paymentInvoice.id,
      paymentData
    });
  };

  const handleSaveAsPDF = async (invoice) => {
    if (!appSettings) {
      alert('Company settings not loaded. Please wait a moment and try again.');
      return;
    }
    if (!invoice) {
      alert('No invoice data to generate PDF!');
      return;
    }
    generateCleanPDF(invoice, appSettings, 'invoice');
  };

  const handleGenerateShareableLink = async () => {
    if (!previewInvoice?.id) {
      alert("No invoice selected.");
      return;
    }
    if (!appSettings) {
      alert("Company settings not loaded yet. Please wait a moment.");
      return;
    }

    setIsGeneratingLink(true);
    try {
      const doc = new jsPDF();
      let yPos = 20;

      if (appSettings.invoice_logo) {
        try {
          doc.addImage(appSettings.invoice_logo, 'PNG', 20, yPos, 40, 20);
          yPos += 25;
        } catch (e) {
          doc.setFontSize(18);
          doc.setFont(undefined, 'bold');
          doc.text(appSettings.company_name || 'Invoice', 20, yPos);
          yPos += 10;
        }
      } else {
        doc.setFontSize(18);
        doc.setFont(undefined, 'bold');
        doc.text(appSettings.company_name || 'Invoice', 20, yPos);
        yPos += 10;
      }

      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      if (appSettings.company_address_line_1) { doc.text(appSettings.company_address_line_1, 20, yPos); yPos += 5; }
      if (appSettings.company_city_state_zip) { doc.text(appSettings.company_city_state_zip, 20, yPos); yPos += 5; }
      if (appSettings.company_phone) { doc.text(`Phone: ${appSettings.company_phone}`, 20, yPos); yPos += 5; }
      if (appSettings.company_email) { doc.text(`Email: ${appSettings.company_email}`, 20, yPos); yPos += 5; }

      yPos += 10;
      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('INVOICE', 20, yPos);
      
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.text(`Invoice #: ${previewInvoice.invoice_number || 'N/A'}`, 140, yPos);
      yPos += 6;
      doc.text(`Date: ${previewInvoice.date ? format(new Date(previewInvoice.date), 'MM/dd/yyyy') : 'N/A'}`, 140, yPos);
      yPos += 6;
      if (previewInvoice.due_date) {
        doc.text(`Due Date: ${format(new Date(previewInvoice.due_date), 'MM/dd/yyyy')}`, 140, yPos);
        yPos += 6;
      }

      yPos += 10;
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.text('Bill To:', 20, yPos);
      yPos += 6;
      
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      if (previewInvoice.customer_name) { doc.text(previewInvoice.customer_name, 20, yPos); yPos += 5; }
      if (previewInvoice.customer_address) { doc.text(previewInvoice.customer_address, 20, yPos); yPos += 5; }
      if (previewInvoice.customer_phone) { doc.text(`Phone: ${previewInvoice.customer_phone}`, 20, yPos); yPos += 5; }
      if (previewInvoice.customer_email) { doc.text(`Email: ${previewInvoice.customer_email}`, 20, yPos); yPos += 5; }

      if (previewInvoice.job_location && previewInvoice.job_location !== previewInvoice.customer_address) {
        yPos += 5;
        doc.setFont(undefined, 'bold');
        doc.text('Job Location:', 20, yPos);
        yPos += 5;
        doc.setFont(undefined, 'normal');
        doc.text(previewInvoice.job_location, 20, yPos);
        yPos += 5;
      }

      yPos += 10;
      doc.setFillColor(41, 128, 185);
      doc.rect(20, yPos - 5, 170, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('Item', 22, yPos);
      doc.text('Description', 60, yPos);
      doc.text('Qty', 120, yPos);
      doc.text('Unit Price', 140, yPos);
      doc.text('Total', 175, yPos);
      yPos += 8;

      doc.setTextColor(0, 0, 0);
      doc.setFont(undefined, 'normal');
      const items = previewInvoice.items || [];
      
      items.forEach((item, index) => {
        if (index % 2 === 0) {
          doc.setFillColor(245, 245, 245);
          doc.rect(20, yPos - 5, 170, 8, 'F');
        }
        doc.text(item.product_name || '', 22, yPos);
        doc.text(item.description || '', 60, yPos);
        doc.text((item.quantity || 0).toString(), 122, yPos);
        doc.text(`$${(item.unit_price || 0).toFixed(2)}`, 145, yPos);
        doc.text(`$${(item.total || 0).toFixed(2)}`, 175, yPos);
        yPos += 8;
      });

      yPos += 10;
      const rightX = 140;
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.text('Subtotal:', rightX, yPos);
      doc.text(`$${(previewInvoice.subtotal || 0).toFixed(2)}`, 180, yPos);
      yPos += 6;

      if (!previewInvoice.tax_exempt) {
        doc.text(`Tax (${previewInvoice.tax_rate || 0}%):`, rightX, yPos);
        doc.text(`$${(previewInvoice.tax_amount || 0).toFixed(2)}`, 180, yPos);
        yPos += 6;
      }

      doc.setFont(undefined, 'bold');
      doc.setFontSize(12);
      doc.text('Total:', rightX, yPos);
      doc.text(`$${(previewInvoice.total || 0).toFixed(2)}`, 180, yPos);
      yPos += 8;

      if (previewInvoice.amount_paid > 0) {
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        doc.text('Amount Paid:', rightX, yPos);
        doc.text(`$${(previewInvoice.amount_paid || 0).toFixed(2)}`, 180, yPos);
        yPos += 6;

        const balance = (previewInvoice.total || 0) - (previewInvoice.amount_paid || 0);
        doc.setFont(undefined, 'bold');
        doc.text('Balance Due:', rightX, yPos);
        doc.text(`$${balance.toFixed(2)}`, 180, yPos);
      }

      if (previewInvoice.notes) {
        yPos += 15;
        doc.setFontSize(10);
        doc.setFont(undefined, 'bold');
        doc.text('Notes:', 20, yPos);
        yPos += 5;
        doc.setFont(undefined, 'normal');
        const splitNotes = doc.splitTextToSize(previewInvoice.notes, 170);
        doc.text(splitNotes, 20, yPos);
      }

      const pdfBlob = doc.output("blob");
      const pdfFile = new File([pdfBlob], `invoice_${previewInvoice.invoice_number}.pdf`, { type: "application/pdf" });

      const uploadResult = await api.integrations.Core.UploadFile({ file: pdfFile });
      if (!uploadResult?.file_url) throw new Error("File upload failed");

      setShareLink(uploadResult.file_url);
     await api.put(`/invoices/${previewInvoice.id}`, { public_pdf_link: uploadResult.file_url });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    } catch (err) {
      console.error("Error generating link:", err);
      alert("Error generating link: " + (err.message || "Unknown error"));
    } finally {
      setIsGeneratingLink(false);
    }
  };

  const handleCopyLink = () => {
    if (shareLink) {
      navigator.clipboard.writeText(shareLink);
      alert('Link copied to clipboard!');
    }
  };

  const getEmailContent = (invoice) => {
    const customerName = invoice.customer_name || 'Customer';
    const invoiceNumber = invoice.invoice_number || '';
    const businessName = appSettings?.company_name || 'Our Company';
    const businessPhone = appSettings?.company_phone || '';

    const subject = `Invoice #${invoiceNumber} from ${businessName}`;
    const body = `Hello ${customerName},

  Attached is your invoice for the recent service.

  If you have any questions, please feel free to call or reply to this email.

  Thank you,
  ${businessName}
  ${businessPhone}`;

    return { subject, body };
  };

  const handleSendAutomatically = async (invoice) => {
    if (!invoice || !appSettings) return;

    setIsSendingEmail(true);
    localStorage.setItem('preferredEmailMethod', 'automatic');
    setPreferredEmailMethod('automatic');

    try {
      const customerEmail = invoice.customer_email;
      if (!customerEmail) {
        alert('No customer email address available.');
        setIsSendingEmail(false);
        return;
      }

      // Generate PDF and upload to get public URL
      let pdfUrl = invoice.public_pdf_link;
      if (!pdfUrl) {
        // Generate and upload PDF
        const doc = new jsPDF();
        // Simple PDF generation for upload
        doc.setFontSize(18);
        doc.text(`Invoice #${invoice.invoice_number}`, 20, 20);
        const pdfBlob = doc.output("blob");
        const pdfFile = new File([pdfBlob], `invoice_${invoice.invoice_number}.pdf`, { type: "application/pdf" });
        const uploadResult = await api.integrations.Core.UploadFile({ file: pdfFile });
        if (uploadResult?.file_url) {
          pdfUrl = uploadResult.file_url;
          await api.put(`/invoices/${invoice.id}`, { public_pdf_link: pdfUrl });
        }
      }

      // Generate styled HTML email
      const { subject, htmlBody } = generateEmailHTML(invoice, appSettings, 'invoice', pdfUrl);

      await api.integrations.Core.SendEmail({
        to: customerEmail,
        subject: subject,
        body: htmlBody,
        from_name: appSettings?.company_name || undefined
      });

      // Log email in history
      const emailHistory = invoice.email_history || [];
      emailHistory.push({
        sent_at: new Date().toISOString(),
        sent_to: customerEmail,
        method: 'automatic',
        status: 'sent'
      });
           await api.put(`/invoices/${invoice.id}`, { 
        email_history: emailHistory,
        status: invoice.status === 'draft' ? 'sent' : invoice.status
      });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });

      alert('Invoice sent successfully!');
    } catch (err) {
      console.error('Error sending email:', err);
      // Log failed attempt
      const emailHistory = invoice.email_history || [];
      emailHistory.push({
        sent_at: new Date().toISOString(),
        sent_to: invoice.customer_email,
        method: 'automatic',
        status: 'failed'
      });
      await api.put(`/invoices/${invoice.id}`, { email_history: emailHistory });
      setEmailFallbackInvoice(invoice);
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleOpenInEmailApp = async (invoice) => {
    if (!invoice || !appSettings) return;

    localStorage.setItem('preferredEmailMethod', 'manual');
    setPreferredEmailMethod('manual');

    // Open email client selection modal
    setEmailClientModalInvoice(invoice);
  };

  const handleSort = (key, direction) => {
    if (direction === null) {
      setSortBy('date');
      setSortDirection('desc');
    } else {
      setSortBy(key);
      setSortDirection(direction);
    }
  };

  // Smart search function
  const smartSearch = (invoice, term) => {
    if (!term) return true;
    const lowerTerm = term.toLowerCase().trim();
    
    // Check for amount comparisons
    const amountMatch = lowerTerm.match(/^([<>=]+)\s*\$?(\d+\.?\d*)$/);
    if (amountMatch) {
      const [, operator, value] = amountMatch;
      const numValue = parseFloat(value);
      const total = invoice.total || 0;
      
      switch (operator) {
        case '>': return total > numValue;
        case '<': return total < numValue;
        case '>=': return total >= numValue;
        case '<=': return total <= numValue;
        case '=': case '==': return Math.abs(total - numValue) < 0.01;
        default: break;
      }
    }

    // Status keywords
    if (['paid', 'unpaid', 'sent', 'overdue', 'draft'].includes(lowerTerm)) {
      if (lowerTerm === 'unpaid') {
        return (invoice.amount_paid || 0) < (invoice.total || 0);
      }
      return invoice.status === lowerTerm;
    }

    // Standard text search
    const searchFields = [
      invoice.invoice_number,
      invoice.customer_name,
      invoice.customer_email,
      invoice.status,
      invoice.total?.toFixed(2),
    ].filter(Boolean).join(' ').toLowerCase();

    return searchFields.includes(lowerTerm);
  };

  // Filter by date range
  const filterByDate = (invoice, filter) => {
    if (filter === 'all') return true;
    const invoiceDate = new Date(invoice.date);
    const today = startOfDay(new Date());
    
    switch (filter) {
      case 'today': return invoiceDate >= today;
      case 'week': return invoiceDate >= startOfWeek(today);
      case 'month': return invoiceDate >= startOfMonth(today);
      case 'quarter': return invoiceDate >= startOfQuarter(today);
      case 'year': return invoiceDate >= startOfYear(today);
      default: return true;
    }
  };

  const filteredAndSortedInvoices = useMemo(() => {
    let filtered = invoices.filter(inv => {
      const matchesSearch = smartSearch(inv, searchTerm);
      const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
      const matchesDate = filterByDate(inv, dateFilter);
      
      if (activeTab === 'cleared') {
        return matchesSearch && matchesStatus && matchesDate && (inv.amount_paid || 0) >= (inv.total || 0);
      } else if (activeTab === 'uncleared') {
        return matchesSearch && matchesStatus && matchesDate && (inv.amount_paid || 0) < (inv.total || 0);
      }
      return matchesSearch && matchesStatus && matchesDate;
    });

    // Sort
    filtered.sort((a, b) => {
      let aVal, bVal;
      switch (sortBy) {
        case 'date':
          aVal = new Date(a.date);
          bVal = new Date(b.date);
          break;
        case 'invoice_number':
          aVal = a.invoice_number || '';
          bVal = b.invoice_number || '';
          break;
        case 'customer':
          aVal = a.customer_name || '';
          bVal = b.customer_name || '';
          break;
        case 'amount':
          aVal = a.total || 0;
          bVal = b.total || 0;
          break;
        case 'status':
          aVal = a.status || '';
          bVal = b.status || '';
          break;
        case 'balance':
          aVal = (a.total || 0) - (a.amount_paid || 0);
          bVal = (b.total || 0) - (b.amount_paid || 0);
          break;
        default:
          aVal = new Date(a.date);
          bVal = new Date(b.date);
      }
      
      if (typeof aVal === 'string') {
        return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
    });

    return filtered;
  }, [invoices, searchTerm, statusFilter, dateFilter, activeTab, sortBy, sortDirection]);

  const clearedCount = invoices.filter(inv => (inv.amount_paid || 0) >= (inv.total || 0)).length;
  const unclearedCount = invoices.filter(inv => (inv.amount_paid || 0) < (inv.total || 0)).length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <MobilePageContainer>
      <DocumentListToolbar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search invoices, amounts (>100), status..."
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        statusOptions={[
          { value: 'all', label: 'All Status' },
          { value: 'draft', label: 'Draft' },
          { value: 'sent', label: 'Sent' },
          { value: 'partially_paid', label: 'Partially Paid' },
          { value: 'paid', label: 'Paid' },
          { value: 'overdue', label: 'Overdue' },
        ]}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        sortBy={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          setSortDirection('desc');
        }}
        sortOptions={[
          { value: 'date', label: 'Date' },
          { value: 'invoice_number', label: 'Invoice #' },
          { value: 'customer', label: 'Customer' },
          { value: 'amount', label: 'Amount' },
          { value: 'status', label: 'Status' },
        ]}
        tabs={[
          { value: 'all', label: 'All', count: invoices.length },
          { value: 'uncleared', label: 'Uncleared', count: unclearedCount },
          { value: 'cleared', label: 'Cleared', count: clearedCount },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onNewClick={() => { setEditingInvoice(null); setShowForm(true); }}
        newButtonText="New Invoice"
        />

        {showForm && (
        <DesktopModalWrapper 
          onClose={() => { setShowForm(false); setEditingInvoice(null); clearUrlParams(); }}
          title={editingInvoice ? "Edit Invoice" : "Create Invoice"}
        >
          <InvoiceForm
            key={editingInvoice?.id || 'new'}
            invoice={editingInvoice}
            onSubmit={handleSubmit}
            onCancel={() => { setShowForm(false); setEditingInvoice(null); clearUrlParams(); }}
          />
        </DesktopModalWrapper>
      )}

      {/* Table container - Desktop */}
      <div className="hidden md:block px-4 pb-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-auto">
          <table className="w-full">
            {/* Sticky table header */}
            <thead className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
              <tr>
                <SortableTableHeader sortKey="date" currentSort={sortBy} currentDirection={sortDirection} onSort={handleSort}>
                  Date
                </SortableTableHeader>
                <SortableTableHeader sortKey="invoice_number" currentSort={sortBy} currentDirection={sortDirection} onSort={handleSort}>
                  Invoice #
                </SortableTableHeader>
                <SortableTableHeader sortKey="customer" currentSort={sortBy} currentDirection={sortDirection} onSort={handleSort} className="min-w-[180px]">
                  Customer
                </SortableTableHeader>
                <SortableTableHeader sortKey="status" currentSort={sortBy} currentDirection={sortDirection} onSort={handleSort}>
                  Status
                </SortableTableHeader>
                <SortableTableHeader sortKey="amount" currentSort={sortBy} currentDirection={sortDirection} onSort={handleSort} align="right">
                  Amount
                </SortableTableHeader>
                <SortableTableHeader sortKey="balance" currentSort={sortBy} currentDirection={sortDirection} onSort={handleSort} align="right">
                  Balance
                </SortableTableHeader>
                <SortableTableHeader align="center">Actions</SortableTableHeader>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedInvoices.map((invoice, index) => {
                const amountPaid = invoice.amount_paid || 0;
                const balance = (invoice.total || 0) - amountPaid;
                const isFullyPaid = balance <= 0;

                return (
                  <TableRow
                    key={invoice.id}
                    className={`
                      ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}
                      hover:bg-blue-50/50 transition-colors group cursor-pointer
                    `}
                    style={{ height: '48px' }}
                    onClick={() => handlePreviewInvoice(invoice)}
                  >
                    <TableCell className="py-2 px-3 text-[13px] text-gray-600">
                      {format(new Date(invoice.date), 'M/d/yy')}
                    </TableCell>
                    <TableCell className="py-2 px-3 text-[13px] font-medium text-blue-600">
                      {invoice.invoice_number}
                    </TableCell>
                    <TableCell className="py-2 px-3 text-[13px] font-medium text-gray-900 max-w-[200px] truncate">
                      {invoice.customer_name}
                    </TableCell>
                    <TableCell className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <div className="cursor-pointer hover:bg-gray-100 p-1 rounded-md transition-colors inline-block">
                            <StatusDot status={invoice.status} />
                          </div>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-40">
                          {['draft', 'sent', 'partially_paid', 'paid', 'overdue'].map((s) => (
                            <DropdownMenuItem 
                              key={s} 
                              className="capitalize"
                              onClick={() => {
                                // This uses your existing updateMutation to save the change
                                updateMutation.mutate({ 
                                  id: invoice.id, 
                                  data: { ...invoice, status: s } 
                                });
                              }}
                            >
                              <StatusDot status={s} />
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                    <TableCell className="py-2 px-3 text-[13px] font-medium text-gray-900 text-right">
                      ${invoice.total?.toFixed(2)}
                    </TableCell>
                    <TableCell className={`py-2 px-3 text-[13px] font-medium text-right ${isFullyPaid ? 'text-green-600' : 'text-red-600'}`}>
                      {isFullyPaid ? '—' : `$${balance.toFixed(2)}`}
                    </TableCell>
                    <TableCell className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => handlePreviewInvoice(invoice)}>
                          <Eye className="w-3.5 h-3.5 text-gray-500" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => handleEdit(invoice)}>
                          <Edit2 className="w-3.5 h-3.5 text-gray-500" />
                        </Button>
                        {!isFullyPaid && (
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setPaymentInvoice(invoice)}>
                            <DollarSign className="w-3.5 h-3.5 text-green-600" />
                          </Button>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                              <MoreHorizontal className="w-3.5 h-3.5 text-gray-500" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onClick={() => handleSaveAsPDF(invoice)} className="text-[13px]">
                              <Download className="w-3.5 h-3.5 mr-2" /> Download PDF
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleSendAutomatically(invoice)} className="text-[13px]">
                                                <Send className="w-3.5 h-3.5 mr-2" /> Send Automatically
                                              </DropdownMenuItem>
                                              <DropdownMenuItem onClick={() => handleOpenInEmailApp(invoice)} className="text-[13px]">
                                                <ExternalLink className="w-3.5 h-3.5 mr-2" /> Open in Email App
                                              </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredAndSortedInvoices.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-gray-500 text-[13px]">
                    No invoices found
                  </TableCell>
                </TableRow>
              )}
            </tbody>
            </table>
            </div>
            </div>

      {/* Mobile card view */}
      <div
        className="grid grid-flow-col auto-cols-[minmax(260px,85vw)] overflow-x-auto snap-x snap-mandatory gap-4 pb-4 px-2 touch-pan-x mobile-cards-container md:hidden [&>*]:snap-center"
        style={{ WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}
      >
          {filteredAndSortedInvoices.map((invoice) => {
            const amountPaid = invoice.amount_paid || 0;
            const balance = (invoice.total || 0) - amountPaid;
            const isFullyPaid = balance <= 0;
            return (
              <MobileCard
                key={invoice.id}
                onClick={() => handlePreviewInvoice(invoice)}
                className="border-l-4 border-l-blue-500"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-gray-900">{invoice.invoice_number}</p>
                    <p className="text-sm text-gray-600">{invoice.customer_name}</p>
                  </div>
                  <StatusDot status={invoice.status} />
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">{format(new Date(invoice.date), 'M/d/yy')}</span>
                  <span className="font-semibold text-gray-900">${invoice.total?.toFixed(2)}</span>
                </div>
                <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                  <Button variant="ghost" size="sm" className="flex-1 h-8" onClick={(e) => { e.stopPropagation(); handlePreviewInvoice(invoice); }}>
                    <Eye className="w-4 h-4 mr-1" /> View
                  </Button>
                  <Button variant="ghost" size="sm" className="flex-1 h-8" onClick={(e) => { e.stopPropagation(); handleEdit(invoice); }}>
                    <Edit2 className="w-4 h-4 mr-1" /> Edit
                  </Button>
                  {!isFullyPaid && (
                    <Button variant="ghost" size="sm" className="flex-1 h-8" onClick={(e) => { e.stopPropagation(); setPaymentInvoice(invoice); }}>
                      <DollarSign className="w-4 h-4 mr-1" /> Pay
                    </Button>
                  )}
                </div>
              </MobileCard>
            );
          })}
          {filteredAndSortedInvoices.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No invoices found
            </div>
          )}
        </div>

      <PaymentDialog
        invoice={paymentInvoice}
        open={!!paymentInvoice}
        onClose={() => setPaymentInvoice(null)}
        onSubmit={handleRecordPayment}
      />



      {/* Email Client Selection Modal */}
          {emailClientModalInvoice && (
            <EmailClientModal
              open={!!emailClientModalInvoice}
              onOpenChange={(open) => !open && setEmailClientModalInvoice(null)}
              emailData={{
                to: emailClientModalInvoice.customer_email || '',
                ...getEmailContent(emailClientModalInvoice)
              }}
              onDownloadPDF={() => generateCleanPDF(emailClientModalInvoice, appSettings, 'invoice')}
              documentName={`Invoice_${emailClientModalInvoice.invoice_number || 'document'}.pdf`}
            />
          )}

          {/* Email Fallback Dialog */}
          <Dialog open={!!emailFallbackInvoice} onOpenChange={() => setEmailFallbackInvoice(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Sending Failed</DialogTitle>
                <DialogDescription className="sr-only">
                  Fallback option for sending the email through your own app.
                </DialogDescription>
              </DialogHeader>
              <p className="text-gray-600 mb-4">
                Would you like to send using your own email app instead?
              </p>
              <div className="flex gap-3 justify-end">
                <Button variant="outline" onClick={() => setEmailFallbackInvoice(null)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => {
                    handleOpenInEmailApp(emailFallbackInvoice);
                    setEmailFallbackInvoice(null);
                  }}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <ExternalLink className="w-4 h-4 mr-2" /> Open Email App
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <PersistentModal
            open={!!previewInvoice}
            onOpenChange={() => { setPreviewInvoice(null); setPdfReady(false); setShareLink(null); }}
            title="Invoice Preview"
            className="w-full max-w-full md:max-w-5xl h-[90vh] md:h-auto md:max-h-[90vh]"
          >
            <div className="flex flex-col h-full">
              <div className="flex flex-wrap gap-2 pt-4 border-t mt-2 shrink-0">
                <Button variant="outline" size="sm" onClick={() => { handleEdit(previewInvoice); setPreviewInvoice(null); }}>
                  <Edit2 className="w-4 h-4 mr-2" /> Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => { setPreviewInvoice(null); setPdfReady(false); setShareLink(null); }}>
                  <X className="w-4 h-4 mr-2" /> Close
                </Button>
                <Button variant="outline" size="sm" onClick={() => openPDFInNewTab(previewInvoice, appSettings, 'invoice')} disabled={!appSettings}>
                  <Eye className="w-4 h-4 mr-2" /> View PDF
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleSaveAsPDF(previewInvoice)} disabled={!appSettings}>
                  <Download className="w-4 h-4 mr-2" /> Download PDF
                </Button>
                <Button size="sm" onClick={handleGenerateShareableLink} disabled={isGeneratingLink} className="bg-blue-600 hover:bg-blue-700">
                  {isGeneratingLink ? 'Generating...' : 'Share Link'}
                </Button>
                <Button 
                    size="sm" 
                    onClick={() => handleSendAutomatically(previewInvoice)} 
                    disabled={isSendingEmail}
                    className={`${preferredEmailMethod === 'automatic' ? 'bg-blue-700 ring-2 ring-blue-300' : 'bg-blue-600'} hover:bg-blue-700`}
                  >
                    <Send className="w-4 h-4 mr-2" /> {isSendingEmail ? 'Sending...' : 'Send Automatically'}
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={() => handleOpenInEmailApp(previewInvoice)} 
                    variant="outline"
                    className={preferredEmailMethod === 'manual' ? 'ring-2 ring-blue-300' : ''}
                  >
                    <ExternalLink className="w-4 h-4 mr-2" /> Open in Email App
                  </Button>
              </div>
              {shareLink && (
                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg shrink-0">
                  <p className="text-sm font-semibold text-green-900 mb-2">✅ Link Generated!</p>
                  <div className="flex gap-2">
                    <input type="text" value={shareLink} readOnly className="flex-1 px-3 py-1.5 border rounded bg-white text-sm" />
                    <Button variant="outline" size="sm" onClick={handleCopyLink}>Copy</Button>
                  </div>
                </div>
              )}
              <div className="flex-1 min-h-0">
                {!appSettings ? (
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
                      <p className="text-gray-600">Loading...</p>
                    </div>
                  </div>
                ) : previewInvoice ? (
                  <DocumentPreview>
                    <InvoicePDF invoice={previewInvoice} />
                  </DocumentPreview>
                ) : null}
              </div>
            </div>
          </PersistentModal>
    </MobilePageContainer>
  );
}
