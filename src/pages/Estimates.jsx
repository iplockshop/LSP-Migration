import React, { useState, useEffect, useMemo, useCallback } from "react";
import { api } from "@/api/apiClient"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Eye, Edit2, FileText, Download, X, Mail, MoreHorizontal, Send, ExternalLink, Briefcase } from "lucide-react";
import { format, startOfDay, startOfWeek, startOfMonth, startOfQuarter, startOfYear } from "date-fns";
import EstimateForm from "../components/estimates/EstimateForm";
import EstimatePDF from "../components/estimates/EstimatePDF";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { TableCell, TableRow } from "@/components/ui/table";
import DesktopModalWrapper from "../components/ui/DesktopModalWrapper";
import { jsPDF } from "jspdf";
import navigationService from "../components/shared/utils/navigationService";
import { useLocation, useNavigate } from "react-router-dom";
import { generateCleanPDF, openPDFInNewTab } from "../components/utils/generateCleanPDF";
import { generateEmailHTML } from "../components/utils/generateEmailHTML";
import EmailClientModal from "../components/shared/ui/EmailClientModal";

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

export default function Estimates() {
  const [showForm, setShowForm] = useState(false);
  const [editingEstimate, setEditingEstimate] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

   // 🔥 Declare first so it's available everywhere
  let estimateIdFromUrl, actionFromUrl, customerIdFromUrl;

  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [sortDirection, setSortDirection] = useState('desc');
  const [previewEstimate, setPreviewEstimate] = useState(null);
  const [pdfReady, setPdfReady] = useState(false);
  const [shareLink, setShareLink] = useState(null);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailFallbackEstimate, setEmailFallbackEstimate] = useState(null);

  const [preferredEmailMethod, setPreferredEmailMethod] = useState(() => {
    return localStorage.getItem('preferredEmailMethod') || null;
  });

  const [emailClientModalEstimate, setEmailClientModalEstimate] = useState(null);

  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();

  // 🔥 URL params assigned AFTER declaration but BEFORE use
  const urlParams = new URLSearchParams(location.search);
  estimateIdFromUrl = urlParams.get('id');
  actionFromUrl = urlParams.get('action');
  customerIdFromUrl = urlParams.get('customerId');

  // 🔥 must exist before effects reference it
  const [urlProcessed, setUrlProcessed] = useState(false);

  // Sync with desktop search from URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlSearch = urlParams.get('search');

    if (urlSearch && !estimateIdFromUrl && !actionFromUrl) {
      setSearchTerm(urlSearch);
    }

    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const search = params.get('search') || '';

      if (!estimateIdFromUrl && !actionFromUrl) {
        setSearchTerm(search);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [estimateIdFromUrl, actionFromUrl]);

  const clearUrlParams = () => {
    navigate(location.pathname, { replace: true });
  };

 const { data: estimates, isLoading } = useQuery({
  queryKey: ['estimates'],
  queryFn: async () => {
    const res = await api.get("/estimates?sort=-date");
    return Array.isArray(res) ? res : res?.data || [];
  },
  initialData: [],
});

const normalizedEstimates = useMemo(() => {
  return (estimates || []).map(est => ({
    ...est,
    estimate_number: est.estimate_number ?? null,
  }));
}, [estimates]);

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
    if (urlProcessed) return;

    const prefillData = navigationService.getPrefillData('estimate_prefill');
    if (prefillData && actionFromUrl === 'new') {
      setEditingEstimate(prefillData);
      setShowForm(true);
      navigationService.clearPrefillData('estimate_prefill');
      setUrlProcessed(true);
      return;
    }

    if (estimateIdFromUrl && estimates.length > 0) {
      const estimate = estimates.find(est => est.id === estimateIdFromUrl);
      if (estimate) {
        if (actionFromUrl === 'edit') {
          handleEdit(estimate);
        } else {
          handlePreviewEstimate(estimate);
        }
        setUrlProcessed(true);
      }
    }

    if (actionFromUrl === 'new' && customerIdFromUrl && customers.length > 0) {
      const customer = customers.find(c => c.id === customerIdFromUrl);
      if (customer) {
        setEditingEstimate({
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
  }, [estimateIdFromUrl, actionFromUrl, customerIdFromUrl, estimates, customers, urlProcessed]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePreviewEstimate = useCallback(async (estimate) => {
    if (!estimate?.id) {
      setPreviewEstimate(estimate);
      return;
    }
    // If the object already contains full details (line items + customer), use it directly.
    if (Array.isArray(estimate.items) && estimate.customer_id) {
      setPreviewEstimate(estimate);
      return;
    }
    try {
      const fullEstimate = await api.get(`/estimates/${estimate.id}`);
      setPreviewEstimate(fullEstimate?.data || fullEstimate);
    } catch (err) {
      console.error("Failed to fetch full estimate:", err);
      setPreviewEstimate(estimate);
    }
  }, []);

  useEffect(() => {
    if (previewEstimate && appSettings) {
      setTimeout(() => setPdfReady(true), 100);
    } else {
      setPdfReady(false);
    }
  }, [previewEstimate, appSettings]);

 const createMutation = useMutation({
  mutationFn: async (data) => {
    // DO NOT generate estimate number here
    return await api.post("/estimates", data);
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['estimates'] });
    setShowForm(false);
  },
});

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/estimates/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['estimates'] });
      setShowForm(false);
      setEditingEstimate(null);
    },
  });

  const generateNextInvoiceNumber = async () => {
    let maxNumber = 0;
    const existingInvoices = await api.get("/invoices");

    existingInvoices.forEach(inv => {
      if (inv.invoice_number && inv.invoice_number.startsWith("INV-")) {
        const num = parseInt(inv.invoice_number.replace("INV-", ""), 10);
        if (!isNaN(num) && num > maxNumber) {
          maxNumber = num;
        }
      }
    });

    return `INV-${maxNumber + 1}`;
  };

  const convertToInvoiceMutation = useMutation({
    mutationFn: async (estimate) => {
      const finalInvoiceNumber = await generateNextInvoiceNumber();
      const invoiceData = {
        invoice_number: finalInvoiceNumber,
        customer_id: estimate.customer_id,
        customer_name: estimate.customer_name,
        customer_email: estimate.customer_email,
        customer_phone: estimate.customer_phone,
        customer_address: estimate.customer_address,
        job_location: estimate.job_location,
        job_location_name: estimate.job_location_name,
        date: new Date().toISOString().split('T')[0],
        items: estimate.items || [],
        subtotal: estimate.subtotal,
        tax_rate: estimate.tax_rate,
        tax_amount: estimate.tax_amount,
        tax_exempt: estimate.tax_exempt,
        total: estimate.total,
        status: 'draft',
        notes: estimate.notes
      };

      const invoice = await api.post("/invoices", invoiceData);

      await api.put(`/estimates/${estimate.id}`, { status: 'accepted' });

      return invoice;
    },
    onSuccess: (invoice) => {
      queryClient.invalidateQueries({ queryKey: ['estimates'] });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      alert('Estimate converted to invoice successfully!');
      navigationService.invoices.toEdit(navigate, invoice.id);
    },
  });

  const convertToJobMutation = useMutation({
    mutationFn: async (estimate) => {
      // Generate job name from estimate
      const jobName = estimate.items && estimate.items.length > 0 
        ? estimate.items[0].product_name || 'Job from Estimate'
        : `Job from Estimate #${estimate.estimate_number || 'Unknown'}`;

      // Summarize items in job nature
      const itemsSummary = estimate.items && estimate.items.length > 0
        ? estimate.items.map(item => `${item.product_name || item.description || 'Item'} (x${item.quantity || 1})`).join(', ')
        : 'Services from estimate';

      // Combine estimate notes with reference
      const estimateReference = estimate.estimate_number 
        ? `Created from Estimate #${estimate.estimate_number}` 
        : 'Created from estimate';
      const combinedNotes = estimate.notes 
        ? `${estimateReference}\n\nOriginal Estimate Notes: ${estimate.notes}`
        : estimateReference;

      const jobData = {
        job_name: jobName,
        customer_id: estimate.customer_id,
        customer_name: estimate.customer_name,
        customer_phone: estimate.customer_phone,
        customer_email: estimate.customer_email,
        customer_address: estimate.customer_address,
        job_address: estimate.job_location || estimate.customer_address || '',
        job_nature: itemsSummary,
        scheduled_date: new Date().toISOString().split('T')[0],
        scheduled_time: new Date().toTimeString().slice(0, 5),
        status: 'scheduled',
        notes: combinedNotes
      };

      const job = await api.post("/jobs", jobData);

      // Update estimate status to indicate job created
      await api.put(`/estimates/${estimate.id}`, { status: 'converted_to_job' });

      return job;
    },
    onSuccess: (job) => {
      queryClient.invalidateQueries({ queryKey: ['estimates'] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      alert('Job created successfully from estimate!');
      navigate(`/jobs?id=${job.id}&action=edit`);
    },
  });

  const handleSubmit = async (data) => {
    if (editingEstimate && editingEstimate.id) {
      return await updateMutation.mutateAsync({ id: editingEstimate.id, data });
    } else {
      return await createMutation.mutateAsync(data);
    }
  };

  const handleEdit = useCallback(async (estimate) => {
    if (!estimate?.id) {
      setEditingEstimate(estimate);
      setShowForm(true);
      return;
    }
    // If the object already contains full details (line items + customer), use it directly.
    if (Array.isArray(estimate.items) && estimate.customer_id) {
      setEditingEstimate(estimate);
      setShowForm(true);
      return;
    }
    try {
      const fullEstimate = await api.get(`/estimates/${estimate.id}`);
      setEditingEstimate(fullEstimate?.data || fullEstimate);
    } catch (err) {
      console.error("Failed to fetch full estimate for edit:", err);
      setEditingEstimate(estimate);
    }
    setShowForm(true);
  }, []);

  const handleConvertToInvoice = (estimate) => {
    if (window.confirm('Convert this estimate to an invoice?')) {
      convertToInvoiceMutation.mutate(estimate);
    }
  };

  const handleConvertToJob = (estimate) => {
    if (window.confirm('Create a job from this estimate?')) {
      convertToJobMutation.mutate(estimate);
    }
  };

  const handleSaveAsPDF = async (estimate) => {
    if (!appSettings) {
      alert('Company settings not loaded. Please wait a moment and try again.');
      return;
    }
    if (!estimate) {
      alert('No estimate data to generate PDF!');
      return;
    }
    generateCleanPDF(estimate, appSettings, 'estimate');
  };

  const handleGenerateShareableLink = async () => {
    if (!previewEstimate?.id) {
      alert("No estimate selected.");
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
          doc.text(appSettings.company_name || 'Estimate', 20, yPos);
          yPos += 10;
        }
      } else {
        doc.setFontSize(18);
        doc.setFont(undefined, 'bold');
        doc.text(appSettings.company_name || 'Estimate', 20, yPos);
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
      doc.text('ESTIMATE', 20, yPos);

      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.text(`Estimate #: ${previewEstimate.estimate_number || 'N/A'}`, 140, yPos);
      yPos += 6;
      doc.text(`Date: ${previewEstimate.date ? format(new Date(previewEstimate.date), 'MM/dd/yyyy') : 'N/A'}`, 140, yPos);
      yPos += 6;
      if (previewEstimate.valid_until) {
        doc.text(`Valid Until: ${format(new Date(previewEstimate.valid_until), 'MM/dd/yyyy')}`, 140, yPos);
        yPos += 6;
      }

      yPos += 10;
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.text('Customer:', 20, yPos);
      yPos += 6;

      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      if (previewEstimate.customer_name) { doc.text(previewEstimate.customer_name, 20, yPos); yPos += 5; }
      if (previewEstimate.customer_address) { doc.text(previewEstimate.customer_address, 20, yPos); yPos += 5; }
      if (previewEstimate.customer_phone) { doc.text(`Phone: ${previewEstimate.customer_phone}`, 20, yPos); yPos += 5; }
      if (previewEstimate.customer_email) { doc.text(`Email: ${previewEstimate.customer_email}`, 20, yPos); yPos += 5; }

      if (previewEstimate.job_location && previewEstimate.job_location !== previewEstimate.customer_address) {
        yPos += 5;
        doc.setFont(undefined, 'bold');
        doc.text('Job Location:', 20, yPos);
        yPos += 5;
        doc.setFont(undefined, 'normal');
        doc.text(previewEstimate.job_location, 20, yPos);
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
      const items = previewEstimate.items || [];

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
      doc.text(`$${(previewEstimate.subtotal || 0).toFixed(2)}`, 180, yPos);
      yPos += 6;

      if (!previewEstimate.tax_exempt) {
        doc.text(`Tax (${previewEstimate.tax_rate || 0}%):`, rightX, yPos);
        doc.text(`$${(previewEstimate.tax_amount || 0).toFixed(2)}`, 180, yPos);
        yPos += 6;
      }

      doc.setFont(undefined, 'bold');
      doc.setFontSize(12);
      doc.text('Total:', rightX, yPos);
      doc.text(`$${(previewEstimate.total || 0).toFixed(2)}`, 180, yPos);

      if (previewEstimate.notes) {
        yPos += 15;
        doc.setFontSize(10);
        doc.setFont(undefined, 'bold');
        doc.text('Notes:', 20, yPos);
        yPos += 5;
        doc.setFont(undefined, 'normal');
        const splitNotes = doc.splitTextToSize(previewEstimate.notes, 170);
        doc.text(splitNotes, 20, yPos);
      }

      const pdfBlob = doc.output("blob");
      const pdfFile = new File([pdfBlob], `estimate_${previewEstimate.estimate_number}.pdf`, { type: "application/pdf" });

      const uploadResult = await api.integrations.Core.UploadFile({ file: pdfFile });
      if (!uploadResult?.file_url) throw new Error("File upload failed");

      setShareLink(uploadResult.file_url);
      await api.put(`/estimates/${previewEstimate.id}`, { public_pdf_link: uploadResult.file_url });
      queryClient.invalidateQueries({ queryKey: ['estimates'] });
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

  const getEmailContent = (estimate) => {
    const customerName = estimate.customer_name || 'Customer';
    const estimateNumber = estimate.estimate_number || '';
    const businessName = appSettings?.company_name || 'Our Company';
    const businessPhone = appSettings?.company_phone || '';

    const subject = `Estimate #${estimateNumber} from ${businessName}`;
    const body = `Hello ${customerName},

  Attached is your estimate for the recent service.

  If you have any questions, please feel free to call or reply to this email.

  Thank you,
  ${businessName}
  ${businessPhone}`;

    return { subject, body };
  };

  const handleSendAutomatically = async (estimate) => {
    if (!estimate || !appSettings) return;

    setIsSendingEmail(true);
    localStorage.setItem('preferredEmailMethod', 'automatic');
    setPreferredEmailMethod('automatic');

    try {
      const customerEmail = estimate.customer_email;
      if (!customerEmail) {
        alert('No customer email address available.');
        setIsSendingEmail(false);
        return;
      }

      let pdfUrl = estimate.public_pdf_link;
      if (!pdfUrl) {
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.text(`Estimate #${estimate.estimate_number}`, 20, 20);
        const pdfBlob = doc.output("blob");
        const pdfFile = new File([pdfBlob], `estimate_${estimate.estimate_number}.pdf`, { type: "application/pdf" });
        const uploadResult = await api.integrations.Core.UploadFile({ file: pdfFile });
        if (uploadResult?.file_url) {
          pdfUrl = uploadResult.file_url;
          await api.put(`/estimates/${estimate.id}`, { public_pdf_link: pdfUrl });
        }
      }

      const { subject, htmlBody } = generateEmailHTML(estimate, appSettings, 'estimate', pdfUrl);

      await api.integrations.Core.SendEmail({
        to: customerEmail,
        subject: subject,
        body: htmlBody,
        from_name: appSettings?.company_name || undefined
      });

      const emailHistory = estimate.email_history || [];
      emailHistory.push({
        sent_at: new Date().toISOString(),
        sent_to: customerEmail,
        method: 'automatic',
        status: 'sent'
      });
      await api.put(`/estimates/${estimate.id}`, {
        email_history: emailHistory,
        status: estimate.status === 'draft' ? 'sent' : estimate.status
      });
      queryClient.invalidateQueries({ queryKey: ['estimates'] });

      alert('Estimate sent successfully!');
    } catch (err) {
      console.error('Error sending email:', err);
      const emailHistory = estimate.email_history || [];
      emailHistory.push({
        sent_at: new Date().toISOString(),
        sent_to: estimate.customer_email,
        method: 'automatic',
        status: 'failed'
      });
      await api.put(`/estimates/${estimate.id}`, { email_history: emailHistory });
      setEmailFallbackEstimate(estimate);
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleOpenInEmailApp = async (estimate) => {
    if (!estimate || !appSettings) return;

    localStorage.setItem('preferredEmailMethod', 'manual');
    setPreferredEmailMethod('manual');

    setEmailClientModalEstimate(estimate);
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

  const smartSearch = (estimate, term) => {
    if (!term) return true;
    const lowerTerm = term.toLowerCase().trim();

    const amountMatch = lowerTerm.match(/^([<>=]+)\s*\$?(\d+\.?\d*)$/);
    if (amountMatch) {
      const [, operator, value] = amountMatch;
      const numValue = parseFloat(value);
      const total = estimate.total || 0;

      switch (operator) {
        case '>': return total > numValue;
        case '<': return total < numValue;
        case '>=': return total >= numValue;
        case '<=': return total <= numValue;
        case '=': case '==': return Math.abs(total - numValue) < 0.01;
        default: break;
      }
    }

    if (['accepted', 'declined', 'sent', 'expired', 'draft'].includes(lowerTerm)) {
      return estimate.status === lowerTerm;
    }

    const searchFields = [
      estimate.estimate_number,
      estimate.customer_name,
      estimate.customer_email,
      estimate.status,
      estimate.total?.toFixed(2),
    ].filter(Boolean).join(' ').toLowerCase();

    return searchFields.includes(lowerTerm);
  };

  const filterByDate = (estimate, filter) => {
    if (filter === 'all') return true;
    const estimateDate = new Date(estimate.date);
    const today = startOfDay(new Date());

    switch (filter) {
      case 'today': return estimateDate >= today;
      case 'week': return estimateDate >= startOfWeek(today);
      case 'month': return estimateDate >= startOfMonth(today);
      case 'quarter': return estimateDate >= startOfQuarter(today);
      case 'year': return estimateDate >= startOfYear(today);
      default: return true;
    }
  };

  const filteredAndSortedEstimates = useMemo(() => {
  let filtered = normalizedEstimates.filter(est => {
      const matchesSearch = smartSearch(est, searchTerm);
      const matchesStatus = statusFilter === 'all' || est.status === statusFilter;
      const matchesDate = filterByDate(est, dateFilter);
      return matchesSearch && matchesStatus && matchesDate;
    });

    filtered.sort((a, b) => {
      let aVal, bVal;
      switch (sortBy) {
        case 'date':
          aVal = new Date(a.date);
          bVal = new Date(b.date);
          break;
        case 'estimate_number':
          aVal = a.estimate_number || '';
          bVal = b.estimate_number || '';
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
  }, [normalizedEstimates, searchTerm, statusFilter, dateFilter, sortBy, sortDirection]);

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
        searchPlaceholder="Search estimates, amounts (>100), status..."
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        statusOptions={[
          { value: 'all', label: 'All Status' },
          { value: 'draft', label: 'Draft' },
          { value: 'sent', label: 'Sent' },
          { value: 'accepted', label: 'Accepted' },
          { value: 'declined', label: 'Declined' },
          { value: 'expired', label: 'Expired' },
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
          { value: 'estimate_number', label: 'Estimate #' },
          { value: 'customer', label: 'Customer' },
          { value: 'amount', label: 'Amount' },
          { value: 'status', label: 'Status' },
        ]}
        onNewClick={() => { setEditingEstimate(null); setShowForm(true); }}
        newButtonText="New Estimate"
      />

      {showForm && (
        <DesktopModalWrapper 
          onClose={() => { setShowForm(false); setEditingEstimate(null); clearUrlParams(); }}
          title={editingEstimate ? "Edit Estimate" : "Create Estimate"}
        >
          <EstimateForm
            key={editingEstimate?.id || 'new'}
            estimate={editingEstimate}
            onSubmit={handleSubmit}
            onCancel={() => { setShowForm(false); setEditingEstimate(null); clearUrlParams(); }}
          />
        </DesktopModalWrapper>
      )}

      {/* Table container - Desktop */}
      <div className="hidden md:block px-4 pb-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
              <tr>
                <SortableTableHeader sortKey="date" currentSort={sortBy} currentDirection={sortDirection} onSort={handleSort}>
                  Date
                </SortableTableHeader>
                <SortableTableHeader sortKey="estimate_number" currentSort={sortBy} currentDirection={sortDirection} onSort={handleSort}>
                  Estimate #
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
                <SortableTableHeader align="center">Actions</SortableTableHeader>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedEstimates.map((estimate, index) => (
                <TableRow
                  key={estimate.id}
                  className={`
                    ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}
                    hover:bg-blue-50/50 transition-colors group cursor-pointer
                  `}
                  style={{ height: '48px' }}
                  onClick={() => handlePreviewEstimate(estimate)}
                >
                  <TableCell className="py-2 px-3 text-[13px] text-gray-600">
                    {format(new Date(estimate.date), 'M/d/yy')}
                  </TableCell>
                  <TableCell className="py-2 px-3 text-[13px] font-medium text-blue-600">
                    {estimate.estimate_number}
                  </TableCell>
                  <TableCell className="py-2 px-3 text-[13px] font-medium text-gray-900 max-w-[200px] truncate">
                    {estimate.customer_name}
                  </TableCell>
                  <TableCell className="py-2 px-3">
                    <StatusDot status={estimate.status} />
                  </TableCell>
                  <TableCell className="py-2 px-3 text-[13px] font-medium text-gray-900 text-right">
                    ${estimate.total?.toFixed(2)}
                  </TableCell>
                  <TableCell className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => handlePreviewEstimate(estimate)}>
                        <Eye className="w-3.5 h-3.5 text-gray-500" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => handleEdit(estimate)}>
                        <Edit2 className="w-3.5 h-3.5 text-gray-500" />
                      </Button>
                      {estimate.status !== 'accepted' && (
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => handleConvertToInvoice(estimate)} title="Convert to Invoice">
                          <FileText className="w-3.5 h-3.5 text-green-600" />
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => handleConvertToJob(estimate)} title="Create Job">
                        <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                            <MoreHorizontal className="w-3.5 h-3.5 text-gray-500" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onClick={() => handleSaveAsPDF(estimate)} className="text-[13px]">
                            <Download className="w-3.5 h-3.5 mr-2" /> Download PDF
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleSendAutomatically(estimate)} className="text-[13px]">
                            <Send className="w-3.5 h-3.5 mr-2" /> Send Automatically
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleOpenInEmailApp(estimate)} className="text-[13px]">
                            <ExternalLink className="w-3.5 h-3.5 mr-2" /> Open in Email App
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredAndSortedEstimates.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-gray-500 text-[13px]">
                    No estimates found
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
          {filteredAndSortedEstimates.map((estimate) => (
            <MobileCard
              key={estimate.id}
              onClick={() => handlePreviewEstimate(estimate)}
              className="border-l-4 border-l-blue-500"
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-semibold text-gray-900">{estimate.estimate_number}</p>
                  <p className="text-sm text-gray-600">{estimate.customer_name}</p>
                </div>
                <StatusDot status={estimate.status} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">{format(new Date(estimate.date), 'M/d/yy')}</span>
                <span className="font-semibold text-gray-900">${estimate.total?.toFixed(2)}</span>
              </div>
              <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                <Button variant="ghost" size="sm" className="flex-1 h-8" onClick={(e) => { e.stopPropagation(); handlePreviewEstimate(estimate); }}>
                  <Eye className="w-4 h-4 mr-1" /> View
                </Button>
                <Button variant="ghost" size="sm" className="flex-1 h-8" onClick={(e) => { e.stopPropagation(); handleEdit(estimate); }}>
                  <Edit2 className="w-4 h-4 mr-1" /> Edit
                </Button>
                {estimate.status !== 'accepted' && (
                  <Button variant="ghost" size="sm" className="flex-1 h-8" onClick={(e) => { e.stopPropagation(); handleConvertToInvoice(estimate); }}>
                    <FileText className="w-4 h-4 mr-1" /> Invoice
                  </Button>
                )}
              </div>
            </MobileCard>
          ))}
          {filteredAndSortedEstimates.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No estimates found
            </div>
          )}
        </div>

      {emailClientModalEstimate && (
        <EmailClientModal
          open={!!emailClientModalEstimate}
          onOpenChange={(open) => !open && setEmailClientModalEstimate(null)}
          emailData={{
            to: emailClientModalEstimate.customer_email || '',
            ...getEmailContent(emailClientModalEstimate)
          }}
          onDownloadPDF={() => generateCleanPDF(emailClientModalEstimate, appSettings, 'estimate')}
          documentName={`Estimate_${emailClientModalEstimate.estimate_number || 'document'}.pdf`}
        />
      )}

      <Dialog open={!!emailFallbackEstimate} onOpenChange={() => setEmailFallbackEstimate(null)}>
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
            <Button variant="outline" onClick={() => setEmailFallbackEstimate(null)}>
              Cancel
            </Button>
            <Button 
              onClick={() => {
                handleOpenInEmailApp(emailFallbackEstimate);
                setEmailFallbackEstimate(null);
              }}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <ExternalLink className="w-4 h-4 mr-2" /> Open Email App
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PersistentModal
        open={!!previewEstimate}
        onOpenChange={() => { setPreviewEstimate(null); setPdfReady(false); setShareLink(null); }}
        title="Estimate Preview"
        className="w-full max-w-full md:max-w-5xl h-[90vh] md:h-auto md:max-h-[90vh]"
      >
        <div className="flex flex-col h-full">
          <div className="flex flex-wrap gap-2 pt-4 border-t mt-2 shrink-0">
            <Button variant="outline" size="sm" onClick={() => { handleEdit(previewEstimate); setPreviewEstimate(null); }}>
              <Edit2 className="w-4 h-4 mr-2" /> Edit
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setPreviewEstimate(null); setPdfReady(false); setShareLink(null); }}>
              <X className="w-4 h-4 mr-2" /> Close
            </Button>
            <Button variant="outline" size="sm" onClick={() => openPDFInNewTab(previewEstimate, appSettings, 'estimate')} disabled={!appSettings}>
              <Eye className="w-4 h-4 mr-2" /> View PDF
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleSaveAsPDF(previewEstimate)} disabled={!appSettings}>
              <Download className="w-4 h-4 mr-2" /> Download PDF
            </Button>
            <Button size="sm" onClick={handleGenerateShareableLink} disabled={isGeneratingLink} className="bg-blue-600 hover:bg-blue-700">
              {isGeneratingLink ? 'Generating...' : 'Share Link'}
            </Button>
            <Button 
              size="sm" 
              onClick={() => handleSendAutomatically(previewEstimate)} 
              disabled={isSendingEmail}
              className={`${preferredEmailMethod === 'automatic' ? 'bg-blue-700 ring-2 ring-blue-300' : 'bg-blue-600'} hover:bg-blue-700`}
            >
              <Send className="w-4 h-4 mr-2" /> {isSendingEmail ? 'Sending...' : 'Send Automatically'}
            </Button>
            <Button 
              size="sm" 
              onClick={() => handleOpenInEmailApp(previewEstimate)} 
              variant="outline"
              className={preferredEmailMethod === 'manual' ? 'ring-2 ring-blue-300' : ''}
            >
              <ExternalLink className="w-4 h-4 mr-2" /> Open in Email App
            </Button>
            {previewEstimate?.status !== 'accepted' && (
              <Button size="sm" onClick={() => { handleConvertToInvoice(previewEstimate); setPreviewEstimate(null); }} className="bg-green-600 hover:bg-green-700">
                <FileText className="w-4 h-4 mr-2" /> Convert to Invoice
              </Button>
            )}
            <Button size="sm" onClick={() => { handleConvertToJob(previewEstimate); setPreviewEstimate(null); }} className="bg-blue-600 hover:bg-blue-700">
              <Briefcase className="w-4 h-4 mr-2" /> Create Job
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
            ) : previewEstimate ? (
              <DocumentPreview>
                <EstimatePDF estimate={previewEstimate} />
              </DocumentPreview>
            ) : null}
          </div>
        </div>
      </PersistentModal>

    </MobilePageContainer>
  );
}
