/**
 * Banner component for jobs not linked to a customer
 * Provides options to create, link, or skip customer assignment
 */

import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, UserPlus, Link2, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import CustomerCombobox from "../../../customers/CustomerCombobox";
import CustomerForm from "../../../customers/CustomerForm";
import { api } from "@/api/apiClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export default function JobCustomerLinkBanner({ job, customers, onJobUpdated }) {
  const queryClient = useQueryClient();
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [dismissed, setDismissed] = useState(false);

  // ----------- 🔧 Replace Base44 Update Job -----------
  const linkCustomerMutation = useMutation({
    mutationFn: async ({ customerId }) => {
      const customer = customers.find(c => c.id === customerId);
      if (!customer) throw new Error('Customer not found');

      const addressParts = [
        customer.street,
        customer.city,
        customer.state,
        customer.zip
      ].filter(Boolean);

      const fullAddress = addressParts.join(', ');

      return api.put(`/jobs/${job.id}`, {
        customer_id: customer.id,
        customer_name: customer.payee || `${customer.first_name || ''} ${customer.last_name || ''}`.trim(),
        customer_phone: customer.work_phone || customer.mobile_phone || '',
        customer_email: customer.email || '',
        customer_address: fullAddress,
        temp_customer_name: '',
        temp_customer_phone: ''
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      setShowLinkDialog(false);
      setSelectedCustomerId('');
      if (onJobUpdated) onJobUpdated();
    }
  });

  // ----------- 🔧 Replace Base44 Create + Link Customer -----------
  const createCustomerMutation = useMutation({
    mutationFn: async (customerData) => {
      const newCustomer = await api.post("/customers", customerData);

      const addressParts = [
        newCustomer.street,
        newCustomer.city,
        newCustomer.state,
        newCustomer.zip
      ].filter(Boolean);

      const fullAddress = addressParts.join(', ');

      await api.put(`/jobs/${job.id}`, {
        customer_id: newCustomer.id,
        customer_name: newCustomer.payee || `${newCustomer.first_name || ''} ${newCustomer.last_name || ''}`.trim(),
        customer_phone: newCustomer.work_phone || newCustomer.mobile_phone || '',
        customer_email: newCustomer.email || '',
        customer_address: fullAddress,
        temp_customer_name: '',
        temp_customer_phone: ''
      });

      return newCustomer;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setShowCreateDialog(false);
      if (onJobUpdated) onJobUpdated();
    }
  });

  if (job.customer_id || dismissed) return null;

  const handleLinkCustomer = () => {
    if (selectedCustomerId) {
      linkCustomerMutation.mutate({ customerId: selectedCustomerId });
    }
  };

  const handleCreateCustomer = (customerData) => {
    createCustomerMutation.mutate(customerData);
  };

  const getPrefilledCustomer = () => {
    return {
      payee: job.temp_customer_name || '',
      work_phone: job.temp_customer_phone || '',
      street: job.job_address || ''
    };
  };

  return (
    <>
      <Alert className="bg-amber-50 border-amber-300 mb-4">
        <AlertTriangle className="w-4 h-4 text-amber-600" />
        <AlertDescription className="text-amber-800">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="font-medium">This job is not linked to a customer</p>
              {(job.temp_customer_name || job.temp_customer_phone) && (
                <p className="text-sm mt-1">
                  Contact info: {job.temp_customer_name || 'No name'} 
                  {job.temp_customer_phone && ` • ${job.temp_customer_phone}`}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => setShowCreateDialog(true)}
                className="bg-amber-600 hover:bg-amber-700 text-white"
              >
                <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                Create Customer
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowLinkDialog(true)}
                className="border-amber-400 text-amber-700 hover:bg-amber-100"
              >
                <Link2 className="w-3.5 h-3.5 mr-1.5" />
                Link Existing
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setDismissed(true)}
                className="text-amber-600 hover:bg-amber-100"
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </AlertDescription>
      </Alert>

      {/* Link Existing Customer */}
      <Dialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Link to Existing Customer</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <CustomerCombobox
              customers={customers}
              value={selectedCustomerId}
              onValueChange={setSelectedCustomerId}
            />
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowLinkDialog(false)} className="flex-1">
                Cancel
              </Button>
              <Button
                onClick={handleLinkCustomer}
                disabled={!selectedCustomerId || linkCustomerMutation.isPending}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                {linkCustomerMutation.isPending ? 'Linking...' : 'Link Customer'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create New Customer */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Customer</DialogTitle>
          </DialogHeader>
          <CustomerForm
            customer={getPrefilledCustomer()}
            onSubmit={handleCreateCustomer}
            onCancel={() => setShowCreateDialog(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
