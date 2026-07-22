import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Users, FileText, Briefcase, FileCheck } from 'lucide-react';
import { api } from '@/api/apiClient';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';

export default function GlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDesktop, setIsDesktop] = useState(false);
  const searchInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 1024);
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

 useEffect(() => {
  if (isOpen && searchInputRef.current) {
    searchInputRef.current.focus();
  }
}, [isOpen]);

// Fetch all data
const { data: customers = [] } = useQuery({
  queryKey: ['customers'],
  queryFn: () => api.get("/customers").then(data => Array.isArray(data) ? data : []),
  initialData: [],
});

const { data: invoices = [] } = useQuery({
  queryKey: ['invoices'],
  queryFn: () => api.get("/invoices").then(res => res),
  initialData: [],
});

// FIXED: changed queryKey AND api call
const { data: estimates = [] } = useQuery({
  queryKey: ['estimates'],     // <-- FIXED HERE
  queryFn: () => api.get("/quotes").then(res => res),  // <-- FIXED HERE
  initialData: [],
});

const { data: jobs = [] } = useQuery({
  queryKey: ['jobs'],
  queryFn: () => api.get("/jobs").then(data => Array.isArray(data) ? data : []),
  initialData: [],
});


  // Filter results
  const getFilteredResults = () => {
    if (!searchTerm.trim()) return { customers: [], invoices: [], estimates: [], jobs: [] };
    
    const term = searchTerm.toLowerCase().trim();
    
    const filteredCustomers = customers.filter(c => {
      const searchableText = [
        c.payee,
        c.first_name,
        c.last_name,
        c.organization,
        c.email,
        c.work_phone,
        c.mobile_phone,
        c.street,
        c.city,
        c.state,
        c.zip
      ].filter(Boolean).join(' ').toLowerCase();
      return searchableText.includes(term);
    }).slice(0, 5);

    const filteredInvoices = invoices.filter(inv => {
      const searchableText = [
        inv.invoice_number,
        inv.customer_name,
        inv.status,
        inv.total?.toString()
      ].filter(Boolean).join(' ').toLowerCase();
      return searchableText.includes(term);
    }).slice(0, 5);

    const filteredEstimates = estimates.filter(est => {
      const searchableText = [
        est.quote_number,
        est.customer_name,
        est.status,
        est.total?.toString()
      ].filter(Boolean).join(' ').toLowerCase();
      return searchableText.includes(term);
    }).slice(0, 5);

    const filteredJobs = jobs.filter(job => {
      const searchableText = [
        job.job_name,
        job.customer_name,
        job.job_address,
        job.status
      ].filter(Boolean).join(' ').toLowerCase();
      return searchableText.includes(term);
    }).slice(0, 5);

    return {
      customers: filteredCustomers,
      invoices: filteredInvoices,
      estimates: filteredEstimates,
      jobs: filteredJobs
    };
  };

  const results = getFilteredResults();
  const hasResults = results.customers.length > 0 || results.invoices.length > 0 || 
                     results.estimates.length > 0 || results.jobs.length > 0;

  const handleOpenCustomer = (customer) => {
    navigate(createPageUrl('Customers'));
    setIsOpen(false);
    setSearchTerm('');
    // URL param will trigger customer detail view
    setTimeout(() => {
      const url = `${createPageUrl('Customers')}?id=${customer.id}`;
      window.location.href = url;
    }, 100);
  };

  const handleOpenInvoice = (invoice) => {
    navigate(`${createPageUrl('Invoices')}?id=${invoice.id}`);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleOpenEstimate = (estimate) => {
    navigate(`${createPageUrl('Estimates')}?id=${estimate.id}`);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleOpenJob = (job) => {
    navigate(`${createPageUrl('Jobs')}?id=${job.id}`);
    setIsOpen(false);
    setSearchTerm('');
  };

  return (
    <>
      {/* Hidden trigger button */}
      <button
        data-global-search
        onClick={() => setIsOpen(true)}
        className="hidden"
        aria-hidden="true"
      />

      {/* Search Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-50 flex flex-col"
          onClick={() => setIsOpen(false)}
        >
          <div 
            className="bg-white w-full flex flex-col h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 border-b border-gray-200 bg-white sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
                <Input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search customers, invoices, jobs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="flex-1 border-none focus-visible:ring-0 text-lg"
                />
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-600" />
                </button>
              </div>
            </div>

            {/* Results */}
            <div className="flex-1 overflow-y-auto p-4">
              {!searchTerm.trim() && (
                <div className="text-center py-12 text-gray-500">
                  <Search className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-lg">Start typing to search</p>
                  <p className="text-sm mt-1">Search across customers, invoices, estimates, and jobs</p>
                </div>
              )}

              {searchTerm.trim() && !hasResults && (
                <div className="text-center py-12 text-gray-500">
                  <p className="text-lg">No results found</p>
                  <p className="text-sm mt-1">Try a different search term</p>
                </div>
              )}

              {/* Customers */}
              {results.customers.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Users className="w-5 h-5 text-blue-600" />
                    <h3 className="font-semibold text-gray-900">Customers</h3>
                  </div>
                  <div className="space-y-2">
                    {results.customers.map(customer => (
                      <button
                        key={customer.id}
                        onClick={() => handleOpenCustomer(customer)}
                        className="w-full text-left p-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg transition-colors"
                      >
                        <p className="font-medium text-gray-900">
                          {customer.payee || `${customer.first_name || ''} ${customer.last_name || ''}`.trim()}
                        </p>
                        {customer.organization && (
                          <p className="text-sm text-gray-600">{customer.organization}</p>
                        )}
                        {customer.email && (
                          <p className="text-xs text-gray-500 mt-1">{customer.email}</p>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Invoices */}
              {results.invoices.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="w-5 h-5 text-orange-600" />
                    <h3 className="font-semibold text-gray-900">Invoices</h3>
                  </div>
                  <div className="space-y-2">
                    {results.invoices.map(invoice => (
                      <button
                        key={invoice.id}
                        onClick={() => handleOpenInvoice(invoice)}
                        className="w-full text-left p-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium text-gray-900">{invoice.invoice_number}</p>
                            <p className="text-sm text-gray-600">{invoice.customer_name}</p>
                            {invoice.date && (
                              <p className="text-xs text-gray-500 mt-1">
                                {format(new Date(invoice.date), 'MMM d, yyyy')}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-gray-900">
                              ${invoice.total?.toFixed(2) || '0.00'}
                            </p>
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              invoice.status === 'paid' ? 'bg-green-100 text-green-800' :
                              invoice.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {invoice.status}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Estimates */}
              {results.estimates.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <FileCheck className="w-5 h-5 text-green-600" />
                    <h3 className="font-semibold text-gray-900">Estimates</h3>
                  </div>
                  <div className="space-y-2">
                    {results.estimates.map(estimate => (
                      <button
                        key={estimate.id}
                        onClick={() => handleOpenEstimate(estimate)}
                        className="w-full text-left p-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium text-gray-900">{estimate.quote_number}</p>
                            <p className="text-sm text-gray-600">{estimate.customer_name}</p>
                            {estimate.date && (
                              <p className="text-xs text-gray-500 mt-1">
                                {format(new Date(estimate.date), 'MMM d, yyyy')}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-gray-900">
                              ${estimate.total?.toFixed(2) || '0.00'}
                            </p>
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              estimate.status === 'accepted' ? 'bg-green-100 text-green-800' :
                              estimate.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {estimate.status}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Jobs */}
              {results.jobs.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Briefcase className="w-5 h-5 text-purple-600" />
                    <h3 className="font-semibold text-gray-900">Jobs</h3>
                  </div>
                  <div className="space-y-2">
                    {results.jobs.map(job => (
                      <button
                        key={job.id}
                        onClick={() => handleOpenJob(job)}
                        className="w-full text-left p-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg transition-colors"
                      >
                        <p className="font-medium text-gray-900">{job.job_name}</p>
                        <p className="text-sm text-gray-600">{job.customer_name}</p>
                        {job.job_address && (
                          <p className="text-xs text-gray-500 mt-1">{job.job_address}</p>
                        )}
                        {job.scheduled_date && (
                          <p className="text-xs text-gray-500 mt-1">
                            {format(new Date(job.scheduled_date), 'MMM d, yyyy')}
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}