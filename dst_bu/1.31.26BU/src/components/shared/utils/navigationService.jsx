/**
 * Navigation Service
 * Centralized navigation and data flow management
 */

import { createPageUrl } from '@/utils';

class NavigationService {
  constructor() {
    this.prefillData = {};
  }

  // Create page URL
  createUrl(pageName) {
    return createPageUrl(pageName);
  }

  // Store prefill data
  setPrefillData(key, data) {
    this.prefillData[key] = data;
    sessionStorage.setItem(`prefill_${key}`, JSON.stringify(data));
  }

  // Get prefill data
  getPrefillData(key) {
    if (this.prefillData[key]) {
      return this.prefillData[key];
    }
    
    const stored = sessionStorage.getItem(`prefill_${key}`);
    if (stored) {
      this.prefillData[key] = JSON.parse(stored);
      return this.prefillData[key];
    }
    
    return null;
  }

  // Clear prefill data
  clearPrefillData(key) {
    delete this.prefillData[key];
    sessionStorage.removeItem(`prefill_${key}`);
  }

  // Job Navigation
  jobs = {
    toList: (navigate) => navigate(this.createUrl('Jobs')),
    toView: (navigate, jobId) => navigate(`${this.createUrl('Jobs')}?id=${jobId}`),
    toEdit: (navigate, jobId) => navigate(`${this.createUrl('Jobs')}?action=edit&id=${jobId}`),
    toCreate: (navigate, customerId = null) => {
      const url = customerId 
        ? `${this.createUrl('Jobs')}?action=new&customerId=${customerId}`
        : `${this.createUrl('Jobs')}?action=new`;
      navigate(url);
    },
    toInvoice: (navigate, jobId, jobData) => {
      this.setPrefillData('invoice_prefill', {
        source_job_ref: jobId,
        customer_id: jobData.customer_id,
        customer_name: jobData.customer_name,
        job_location: jobData.job_address,
        job_location_name: jobData.job_name
      });
      navigate(`${this.createUrl('Invoices')}?action=new&fromJob=${jobId}`);
    },
    toEstimate: (navigate, jobId, jobData) => {
      this.setPrefillData('estimate_prefill', {
        project_id: jobId,
        customer_id: jobData.customer_id,
        customer_name: jobData.customer_name,
        job_location: jobData.job_address,
        job_location_name: jobData.job_name
      });
      navigate(`${this.createUrl('Estimates')}?action=new&fromJob=${jobId}`);
    }
  };

  // Invoice Navigation
  invoices = {
    toList: (navigate) => navigate(this.createUrl('Invoices')),
    toView: (navigate, invoiceId) => navigate(`${this.createUrl('Invoices')}?id=${invoiceId}`),
    toEdit: (navigate, invoiceId) => navigate(`${this.createUrl('Invoices')}?action=edit&id=${invoiceId}`),
    toCreate: (navigate) => navigate(`${this.createUrl('Invoices')}?action=new`)
  };

  // Estimate Navigation
  estimates = {
    toList: (navigate) => navigate(this.createUrl('Estimates')),
    toView: (navigate, estimateId) => navigate(`${this.createUrl('Estimates')}?id=${estimateId}`),
    toEdit: (navigate, estimateId) => navigate(`${this.createUrl('Estimates')}?action=edit&id=${estimateId}`),
    toCreate: (navigate) => navigate(`${this.createUrl('Estimates')}?action=new`)
  };

  // Customer Navigation
  customers = {
    toList: (navigate) => navigate(this.createUrl('Customers')),
    toView: (navigate, customerId) => navigate(`${this.createUrl('Customers')}?id=${customerId}`),
    toEdit: (navigate, customerId) => navigate(`${this.createUrl('Customers')}?action=edit&id=${customerId}`),
    toCreate: (navigate) => navigate(`${this.createUrl('Customers')}?action=new`)
  };

  // Task Navigation
  tasks = {
    toList: (navigate) => navigate(this.createUrl('Tasks')),
    toCreate: (navigate, taskType = null) => {
      const url = taskType 
        ? `${this.createUrl('Tasks')}?action=new&type=${taskType}`
        : `${this.createUrl('Tasks')}?action=new`;
      navigate(url);
    }
  };

  // Go back with fallback
  goBack(navigate, fallbackPage = 'Dashboard') {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(this.createUrl(fallbackPage));
    }
  }
}

const navigationService = new NavigationService();
export default navigationService;