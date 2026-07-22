/**
 * Job Module - Main Container
 * Manages navigation and state for the job workflow
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useJobViewModel } from './hooks/useJobViewModel';
import { JobListView } from './views/JobListView';
import { JobFormView } from './views/JobFormView';
import { JobDetailView } from './views/JobDetailView';
import { PageHeader } from '../../shared/ui/PageHeader';
import { LoadingScreen } from '../../shared/ui/LoadingScreen';
import { UnsavedChangesDialog, useUnsavedChanges } from '../../shared/ui/UnsavedChangesPrompt';
import navigationService from '../../shared/utils/navigationService';
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/apiClient";
import { useToast } from '../../shared/ui/Toast';

export const JobModule = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const urlParams = new URLSearchParams(location.search);
  
  const action = urlParams.get('action');
  const jobId = urlParams.get('id');
  const customerId = urlParams.get('customerId');
  
  // 🔥 FIX: Rename jobs → rawJobs
  const {
    jobs: rawJobs,
    isLoading,
    createJob,
    updateJob,
    deleteJob,
    completeJob,
    isCreating,
    isUpdating,
    isDeleting,
    isCompleting
  } = useJobViewModel();

  // 🔥 Safe jobs array (prevents undefined.id crash)
  const jobs = Array.isArray(rawJobs)
    ? rawJobs.filter(job => job && job.id)
    : [];

  console.log("Jobs from backend (rawJobs):", rawJobs);
  console.log("Jobs after filtering (jobs):", jobs);

  // 🔥 REPLACED base44.entities.Customer.list()
  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const data = await api.get("/customers");
      return Array.isArray(data) ? data : [];
    },
    initialData: [],
  });

  const [currentView, setCurrentView] = useState('list');
  const [selectedJob, setSelectedJob] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);

  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);
  const { success, error: showError } = useToast();

  // Handle unsaved changes warning
  useUnsavedChanges(hasUnsavedChanges);

  // Determine current view based on URL
  useEffect(() => {
    if (action === 'new') {
      setCurrentView('form');
      setSelectedJob(null);
      
      const prefillData = navigationService.getPrefillData('job_prefill');
      if (prefillData) {
        setSelectedJob(prefillData);
      } else if (customerId) {
        const customer = customers.find(c => c.id === customerId);
        if (customer) {
          const addressParts = [customer.street, customer.city, customer.state, customer.zip].filter(Boolean);
          setSelectedJob({
            customer_id: customer.id,
            customer_name: customer.payee || `${customer.first_name || ''} ${customer.last_name || ''}`.trim(),
            job_address: addressParts.join(', ')
          });
        }
      }
    } else if (action === 'edit' && jobId) {
      setCurrentView('form');
      const job = jobs.find(j => j.id === jobId);
      setSelectedJob(job);
    } else if (jobId) {
      setCurrentView('detail');
      const job = jobs.find(j => j.id === jobId);
      setSelectedJob(job);
    } else {
      setCurrentView('list');
      setSelectedJob(null);
      setHasUnsavedChanges(false);
    }
  }, [action, jobId, customerId, jobs, customers]);

  const handleNavigateAway = (callback) => {
    if (hasUnsavedChanges) {
      setPendingNavigation(() => callback);
      setShowUnsavedDialog(true);
    } else {
      callback();
    }
  };

  const handleConfirmLeave = () => {
    setHasUnsavedChanges(false);
    setShowUnsavedDialog(false);
    if (pendingNavigation) {
      pendingNavigation();
      setPendingNavigation(null);
    }
  };

  const handleCancelLeave = () => {
    setShowUnsavedDialog(false);
    setPendingNavigation(null);
  };

  const handleCreateJob = async (jobData) => {
    await createJob(jobData);
    setHasUnsavedChanges(false);
    navigationService.jobs.toList(navigate);
  };

  const handleUpdateJob = async (jobData) => {
    await updateJob({ id: selectedJob.id, data: jobData });
    setHasUnsavedChanges(false);
    navigationService.jobs.toList(navigate);
  };

  const handleCompleteJob = async (job) => {
    await completeJob(job);
    const invoiceId = job.invoice_id;
    if (invoiceId) {
      navigationService.invoices.toEdit(navigate, invoiceId);
    }
  };

  const handleCancelJob = async () => {
    if (selectedJob) {
      await updateJob({ 
        id: selectedJob.id, 
        data: { ...selectedJob, status: 'cancelled' } 
      });
      setHasUnsavedChanges(false);
    }
  };

  const handleCreateTask = () => {
    if (selectedJob) {
      navigationService.setPrefillData('task_prefill', {
        job_id: selectedJob.id,
        job_name: selectedJob.job_name,
        customer_id: selectedJob.customer_id,
        customer_name: selectedJob.customer_name
      });
      navigate(`${navigationService.createUrl('Tasks')}?action=new&fromJob=${selectedJob.id}`);
    }
  };

  const handleCreateOrder = () => {
    if (selectedJob) {
      navigationService.setPrefillData('task_prefill', {
        task_type: 'order',
        job_id: selectedJob.id,
        job_name: selectedJob.job_name,
        customer_id: selectedJob.customer_id,
        customer_name: selectedJob.customer_name,
        title: `Order for ${selectedJob.job_name}`
      });
      navigate(`${navigationService.createUrl('Tasks')}?action=new&type=order&fromJob=${selectedJob.id}`);
    }
  };

  const handleCreateInvoice = async () => {
    if (!selectedJob) return;

    if (!selectedJob.customer_id) {
      showError('This job must be linked to a customer before creating an invoice.');
      return;
    }

    setIsCreatingInvoice(true);

    const jobItems = await api.get(`/job-items?job_id=${selectedJob.id}`);

    if (!jobItems.length) {
      showError('No billable items found on this job.');
      setIsCreatingInvoice(false);
      return;
    }

    const invoiceItems = jobItems.map(item => ({
      product_id: item.item_id || '_CUSTOM',
      product_name: item.name,
      description: item.description || '',
      quantity: item.quantity,
      unit_price: item.unit_price,
      total: (item.quantity || 0) * (item.unit_price || 0),
      is_custom: item.type === 'service'
    }));

    const existingInvoices = await api.get(`/invoices?source_job_ref=${selectedJob.id}`);

    if (existingInvoices.length > 0) {
      const draftInvoice = existingInvoices[0];

      const draftItemIds = new Set(draftInvoice.items?.map(i => i.product_id) || []);
      const newItems = invoiceItems.filter(item => !draftItemIds.has(item.product_id));

      if (newItems.length > 0) {
        const addNewItems = confirm(`Add ${newItems.length} new item(s) to existing draft invoice?`);

        if (addNewItems) {
          const mergedItems = [...(draftInvoice.items || []), ...newItems];
          const updatedSubtotal = mergedItems.reduce((sum, i) => sum + (i.total || 0), 0);
          const updatedTaxRate = draftInvoice.tax_rate || 0;
          const updatedTaxAmount = updatedSubtotal * (updatedTaxRate / 100);
          const updatedTotal = updatedSubtotal + updatedTaxAmount;

          await api.put(`/invoices/${draftInvoice.id}`, {
            items: mergedItems,
            subtotal: updatedSubtotal,
            tax_amount: updatedTaxAmount,
            total: updatedTotal
          });

          success(`Updated draft invoice with ${newItems.length} new items.`);
        }
      }

      setIsCreatingInvoice(false);
      navigationService.invoices.toEdit(navigate, draftInvoice.id);
      return;
    }

    const defaultTaxRate = 8.625; 
    const initialSubtotal = invoiceItems.reduce((sum, i) => sum + (i.total || 0), 0);
    const initialTaxAmount = initialSubtotal * (defaultTaxRate / 100);
    const initialTotal = initialSubtotal + initialTaxAmount;

    const newInvoiceData = {
      invoice_number: `INV-${Date.now()}`,
      source_job_ref: selectedJob.id,
      customer_id: selectedJob.customer_id,
      customer_name: selectedJob.customer_name,
      customer_email: selectedJob.customer_email || '',
      customer_phone: selectedJob.customer_phone || '',
      customer_address: selectedJob.customer_address || '',
      job_location: selectedJob.job_address,
      job_location_name: selectedJob.job_name,
      date: new Date().toISOString().split('T')[0],
      items: invoiceItems,
      subtotal: initialSubtotal,
      tax_rate: defaultTaxRate,
      tax_amount: initialTaxAmount,
      total: initialTotal,
      tax_exempt: false,
      status: 'draft'
    };

    const newInvoice = await api.post(`/invoices`, newInvoiceData);

    success('Invoice draft created.');
    setIsCreatingInvoice(false);
    navigationService.invoices.toEdit(navigate, newInvoice.id);
  };

  const handleCreateEstimate = async () => {
    if (selectedJob) {
      if (!selectedJob.customer_id) {
        showError('This job must be linked to a customer first.');
        return;
      }

      const jobItems = await api.get(`/job-items?job_id=${selectedJob.id}`);

      const estimateItems = jobItems.map(item => ({
        product_id: item.item_id || '_CUSTOM',
        product_name: item.name,
        description: item.description || '',
        quantity: item.quantity,
        unit_price: item.unit_price,
        total: (item.quantity || 0) * (item.unit_price || 0),
        is_custom: item.type === 'service'
      }));

      navigationService.setPrefillData('estimate_prefill', {
        project_id: selectedJob.id,
        customer_id: selectedJob.customer_id,
        customer_name: selectedJob.customer_name,
        customer_email: selectedJob.customer_email,
        customer_phone: selectedJob.customer_phone,
        customer_address: selectedJob.customer_address,
        job_location: selectedJob.job_address,
        job_location_name: selectedJob.job_name,
        items: estimateItems
      });

      navigationService.estimates.toCreate(navigate);
    }
  };

  const handleCancel = () => {
    handleNavigateAway(() => {
      navigationService.jobs.toList(navigate);
    });
  };

  const handleBack = () => {
    handleNavigateAway(() => {
      navigationService.goBack(navigate, 'Jobs');
    });
  };

  const getBreadcrumbs = () => {
    const breadcrumbs = [{ label: 'Jobs', path: '/jobs' }];
    
    if (currentView === 'form') {
      breadcrumbs.push({
        label: selectedJob?.id ? 'Edit Job' : 'New Job',
        path: location.pathname + location.search
      });
    } else if (currentView === 'detail' && selectedJob) {
      breadcrumbs.push({
        label: selectedJob.job_name,
        path: location.pathname + location.search
      });
    }
    
    return breadcrumbs;
  };

  if (isLoading) {
    return <LoadingScreen message="Loading jobs..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {currentView === 'list' && (
          <>
            <JobListView
              jobs={jobs}
              onViewJob={(job) => navigationService.jobs.toView(navigate, job.id)}
              onEditJob={(job) => navigationService.jobs.toEdit(navigate, job.id)}
              onDeleteJob={deleteJob}
              onCompleteJob={handleCompleteJob}
              onCreateNew={() => navigationService.jobs.toCreate(navigate)}
              isDeleting={isDeleting}
              isCompleting={isCompleting}
            />
          </>
        )}

        {currentView === 'form' && (
          <div className="p-4 md:p-6">
            <PageHeader 
              title={selectedJob?.id ? 'Edit Job' : 'New Job'}
              breadcrumbs={getBreadcrumbs()}
              showBack
              onBack={handleBack}
            />
            <div className="bg-white rounded-lg shadow p-6">
              <JobFormView
                job={selectedJob}
                customers={customers}
                onSubmit={selectedJob?.id ? handleUpdateJob : handleCreateJob}
                onCancel={handleCancel}
                isSubmitting={isCreating || isUpdating}
                onFormChange={() => setHasUnsavedChanges(true)}
              />
            </div>
          </div>
        )}

        {currentView === 'detail' && selectedJob && (
          <div className="p-4 md:p-6">
            <PageHeader 
              title={selectedJob.job_name}
              breadcrumbs={getBreadcrumbs()}
              showBack
              onBack={handleBack}
            />
            <JobDetailView
              job={selectedJob}
              customers={customers}
              onEdit={() => navigationService.jobs.toEdit(navigate, selectedJob.id)}
              onDelete={() => deleteJob(selectedJob.id)}
              onComplete={() => handleCompleteJob(selectedJob)}
              onCreateInvoice={handleCreateInvoice}
              onCreateEstimate={handleCreateEstimate}
              onCancelJob={handleCancelJob}
              onCreateTask={handleCreateTask}
              onCreateOrder={handleCreateOrder}
              isDeleting={isDeleting}
              isCompleting={isCompleting}
              isCancelling={isUpdating}
              isCreatingInvoice={isCreatingInvoice}
              onJobUpdated={() => {
                const job = jobs.find(j => j.id === jobId);
                setSelectedJob(job);
              }}
            />
          </div>
        )}
      </div>

      <UnsavedChangesDialog
        open={showUnsavedDialog}
        onOpenChange={setShowUnsavedDialog}
        onConfirm={handleConfirmLeave}
        onCancel={handleCancelLeave}
      />
    </div>
  );
};
