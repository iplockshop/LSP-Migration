/**
 * Global App Context - Shared State Management
 * Manages data flow between Jobs, Estimates, Invoices, and Customers
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

const AppContext = createContext();

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const navigate = useNavigate();
  
  // Shared state
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [pendingInvoiceData, setPendingInvoiceData] = useState(null);
  const [pendingEstimateData, setPendingEstimateData] = useState(null);
  const [returnPath, setReturnPath] = useState(null);

  // Load from sessionStorage on mount
  useEffect(() => {
    const savedCustomer = sessionStorage.getItem('selectedCustomer');
    const savedJob = sessionStorage.getItem('selectedJob');
    const savedReturnPath = sessionStorage.getItem('returnPath');
    
    if (savedCustomer) setSelectedCustomer(JSON.parse(savedCustomer));
    if (savedJob) setSelectedJob(JSON.parse(savedJob));
    if (savedReturnPath) setReturnPath(savedReturnPath);
  }, []);

  // Save to sessionStorage when state changes
  useEffect(() => {
    if (selectedCustomer) {
      sessionStorage.setItem('selectedCustomer', JSON.stringify(selectedCustomer));
    } else {
      sessionStorage.removeItem('selectedCustomer');
    }
  }, [selectedCustomer]);

  useEffect(() => {
    if (selectedJob) {
      sessionStorage.setItem('selectedJob', JSON.stringify(selectedJob));
    } else {
      sessionStorage.removeItem('selectedJob');
    }
  }, [selectedJob]);

  useEffect(() => {
    if (returnPath) {
      sessionStorage.setItem('returnPath', returnPath);
    } else {
      sessionStorage.removeItem('returnPath');
    }
  }, [returnPath]);

  /**
   * Navigate to create invoice from job
   */
  const createInvoiceFromJob = (job, options = {}) => {
    const invoiceData = {
      customer_id: job.customer_id,
      customer_name: job.customer_name,
      customer_email: job.customer_email || '',
      customer_phone: job.customer_phone || '',
      customer_address: job.customer_address || '',
      job_location: job.job_address || '',
      job_location_name: job.job_name || '',
      source_job_ref: job.id,
      date: new Date().toISOString().split('T')[0],
      items: [],
      status: 'draft',
      notes: job.notes || ''
    };

    setPendingInvoiceData(invoiceData);
    setSelectedJob(job);
    
    if (options.returnTo) {
      setReturnPath(options.returnTo);
    }

    navigate(`${createPageUrl('Invoices')}?action=new&fromJob=${job.id}`);
  };

  /**
   * Navigate to create estimate from job
   */
  const createEstimateFromJob = (job, options = {}) => {
    const estimateData = {
      customer_id: job.customer_id,
      customer_name: job.customer_name,
      customer_email: job.customer_email || '',
      customer_phone: job.customer_phone || '',
      customer_address: job.customer_address || '',
      job_location: job.job_address || '',
      job_location_name: job.job_name || '',
      project_id: job.id,
      date: new Date().toISOString().split('T')[0],
      items: [],
      status: 'draft',
      notes: job.notes || ''
    };

    setPendingEstimateData(estimateData);
    setSelectedJob(job);
    
    if (options.returnTo) {
      setReturnPath(options.returnTo);
    }

    navigate(`${createPageUrl('Estimates')}?action=new&fromJob=${job.id}`);
  };

  /**
   * Navigate to create job for customer
   */
  const createJobForCustomer = (customer, options = {}) => {
    setSelectedCustomer(customer);
    
    if (options.returnTo) {
      setReturnPath(options.returnTo);
    }

    navigate(`${createPageUrl('Jobs')}?action=new&customerId=${customer.id}`);
  };

  /**
   * Navigate to add/edit customer
   */
  const navigateToCustomer = (customerId, options = {}) => {
    if (options.returnTo) {
      setReturnPath(options.returnTo);
    }

    if (customerId) {
      navigate(`${createPageUrl('Customers')}?action=edit&id=${customerId}`);
    } else {
      navigate(`${createPageUrl('Customers')}?action=new`);
    }
  };

  /**
   * Navigate to add expense for job
   */
  const addExpenseForJob = (job, options = {}) => {
    setSelectedJob(job);
    
    if (options.returnTo) {
      setReturnPath(options.returnTo);
    }

    navigate(`${createPageUrl('Expenses')}?action=new&jobId=${job.id}`);
  };

  /**
   * Return to previous path
   */
  const goBack = () => {
    if (returnPath) {
      navigate(returnPath);
      setReturnPath(null);
    } else {
      navigate(-1);
    }
  };

  /**
   * Clear all shared state
   */
  const clearSharedState = () => {
    setSelectedCustomer(null);
    setSelectedJob(null);
    setPendingInvoiceData(null);
    setPendingEstimateData(null);
    setReturnPath(null);
    sessionStorage.removeItem('selectedCustomer');
    sessionStorage.removeItem('selectedJob');
    sessionStorage.removeItem('returnPath');
  };

  const value = {
    // State
    selectedCustomer,
    selectedJob,
    pendingInvoiceData,
    pendingEstimateData,
    returnPath,
    
    // Setters
    setSelectedCustomer,
    setSelectedJob,
    setPendingInvoiceData,
    setPendingEstimateData,
    setReturnPath,
    
    // Navigation helpers
    createInvoiceFromJob,
    createEstimateFromJob,
    createJobForCustomer,
    navigateToCustomer,
    addExpenseForJob,
    goBack,
    clearSharedState
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};