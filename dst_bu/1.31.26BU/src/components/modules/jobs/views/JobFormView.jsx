/**
 * Job Form View with Validation and Change Tracking
 */

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle } from "lucide-react";
import CustomerCombobox from "../../../customers/CustomerCombobox";
import { validateJob } from '../../../shared/utils/validation';
import { useToast } from '../../../shared/ui/Toast';
import { BottomSheet } from "@/components/shared/ui/BottomSheet";
import { PhoneInput } from "@/components/shared/ui/PhoneInput";

export const JobFormView = ({
  job,
  customers,
  onSubmit,
  onCancel,
  isSubmitting,
  onFormChange
}) => {
  const { error: showError } = useToast();
  const [formData, setFormData] = useState({
    job_name: '',
    customer_id: '',
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    customer_address: '',
    temp_customer_name: '',
    temp_customer_phone: '',
    job_address: '',
    job_nature: '',
    scheduled_date: new Date().toISOString().split('T')[0],
    scheduled_time: new Date().toTimeString().slice(0, 5),
    notes: '',
    status: 'scheduled'
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [initialData, setInitialData] = useState(null);

  useEffect(() => {
    if (job) {
      const data = {
        job_name: job.job_name || '',
        customer_id: job.customer_id || '',
        customer_name: job.customer_name || '',
        customer_phone: job.customer_phone || '',
        customer_email: job.customer_email || '',
        customer_address: job.customer_address || '',
        temp_customer_name: job.temp_customer_name || '',
        temp_customer_phone: job.temp_customer_phone || '',
        job_address: job.job_address || '',
        job_nature: job.job_nature || '',
        scheduled_date: job.scheduled_date || new Date().toISOString().split('T')[0],
        scheduled_time: job.scheduled_time || new Date().toTimeString().slice(0, 5),
        notes: job.notes || '',
        status: job.status || 'scheduled'
      };
      setFormData(data);
      setInitialData(data);
    }
  }, [job]);

  // Auto-fill customer details when customer is selected
  useEffect(() => {
    if (formData.customer_id && customers.length > 0) {
      const selectedCustomer = customers.find(c => c.id === formData.customer_id);
      if (selectedCustomer) {
        const addressParts = [
          selectedCustomer.street,
          selectedCustomer.city,
          selectedCustomer.state,
          selectedCustomer.zip
        ].filter(Boolean);
        const fullAddress = addressParts.join(', ');

        setFormData(prev => ({
          ...prev,
          customer_name: selectedCustomer.payee || `${selectedCustomer.first_name || ''} ${selectedCustomer.last_name || ''}`.trim(),
          customer_phone: selectedCustomer.work_phone || selectedCustomer.mobile_phone || '',
          customer_email: selectedCustomer.email || '',
          customer_address: fullAddress,
          job_address: fullAddress || prev.job_address,
          // Clear temp fields when a real customer is selected
          temp_customer_name: '',
          temp_customer_phone: ''
        }));
      }
    }
  }, [formData.customer_id, customers]);

  // Check if customer is linked
  const hasLinkedCustomer = !!formData.customer_id;

  // Track changes
  useEffect(() => {
    if (initialData && onFormChange) {
      const hasChanges = JSON.stringify(formData) !== JSON.stringify(initialData);
      onFormChange(hasChanges);
    }
  }, [formData, initialData, onFormChange]);

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));

    // Validate single field
    const validation = validateJob(formData);
    if (validation.errors[field]) {
      setErrors(prev => ({ ...prev, [field]: validation.errors[field] }));
    } else {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // Clear error when user starts typing
    if (touched[field] && errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Mark all fields as touched
    const allTouched = {};
    Object.keys(formData).forEach(key => {
      allTouched[key] = true;
    });
    setTouched(allTouched);

    // Validate
    const validation = validateJob(formData);

    if (!validation.isValid) {
      setErrors(validation.errors);
      showError('Please fix the errors before submitting');
      return;
    }

    onSubmit(formData);
  };

  const getFieldError = (field) => {
    return touched[field] && errors[field] ? errors[field] : null;
  };

  // For mobile: Use BottomSheet
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  if (isMobile) {
    return (
      <BottomSheet
        open={true}
        onOpenChange={(open) => {
          if (!open) onCancel();
        }}
        title={job ? "Edit Job" : "New Job"}
        showFooter={false}
        maxHeight="90vh"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {Object.keys(errors).length > 0 && (
            <Alert className="bg-red-50 border-red-200">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <AlertDescription className="text-red-800 text-sm">
                Please fix the errors below before submitting
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-1">
            <Label>Customer <span className="text-gray-400 text-xs">(optional)</span></Label>
            <CustomerCombobox
              customers={customers}
              value={formData.customer_id}
              onValueChange={(value) => setFormData({ ...formData, customer_id: value })}
            />
            <p className="text-xs text-gray-500">Leave empty for quick scheduling</p>
          </div>

          {/* Temp customer fields - only show when no customer selected */}
          {!hasLinkedCustomer && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-3">
              <p className="text-xs text-amber-700 font-medium">Quick Schedule - Add customer details later</p>
              <div className="space-y-1">
                <Label>Contact Name</Label>
                <Input
                  value={formData.temp_customer_name}
                  onChange={(e) => setFormData({ ...formData, temp_customer_name: e?.target?.value || '' })}
                  placeholder="Customer or contact name"
                />
              </div>
              <div className="space-y-1">
                <Label>Contact Phone</Label>
                <PhoneInput
                  value={formData.temp_customer_phone}
                  onChange={(e) => setFormData({ ...formData, temp_customer_phone: e?.target?.value || '' })}
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <Label>Job Name <span className="text-red-500">*</span></Label>
            <Input
              value={formData.job_name}
              onChange={(e) => setFormData({ ...formData, job_name: e?.target?.value || '' })}
              placeholder="e.g., Install Security System"
              required
            />
          </div>

          {/* Show customer phone only if customer is linked */}
          {hasLinkedCustomer && (
            <div className="space-y-1">
              <Label>Customer Phone</Label>
              <PhoneInput
                value={formData.customer_phone}
                onChange={(value) =>
                  setFormData({ ...formData, customer_phone: value || '' })
                }
              />

            </div>
          )}

          <div className="space-y-1">
            <Label>Job Address <span className="text-red-500">*</span></Label>
            <Input
              value={formData.job_address}
              onChange={(e) => setFormData({ ...formData, job_address: e?.target?.value || '' })}
              placeholder="Full address"
              required
            />
          </div>

          <div className="space-y-1">
            <Label>Job Description</Label>
            <Textarea
              value={formData.job_nature}
              onChange={(e) => setFormData({ ...formData, job_nature: e?.target?.value || '' })}
              placeholder="Describe the work to be done..."
              rows={3}
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Scheduled Date <span className="text-red-500">*</span></Label>
              <Input
                type="date"
                value={formData.scheduled_date}
                onChange={(e) => setFormData({ ...formData, scheduled_date: e?.target?.value || '' })}
                required
              />
            </div>

            <div className="space-y-1">
              <Label>Scheduled Time</Label>
              <Input
                type="time"
                value={formData.scheduled_time}
                onChange={(e) => setFormData({ ...formData, scheduled_time: e?.target?.value || '' })}
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Status</Label>
            <Select
              value={formData.status}
              onValueChange={(value) => setFormData({ ...formData, status: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="invoiced">Invoiced</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label>Notes</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e?.target?.value || '' })}
              placeholder="Additional notes..."
              rows={3}
            />
          </div>

          <div className="flex gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1"
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : (job ? 'Update Job' : 'Create Job')}
            </Button>
          </div>
        </form>
      </BottomSheet>
    );
  }

  // Desktop: Full page form
  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {Object.keys(errors).length > 0 && (
        <Alert className="bg-red-50 border-red-200">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <AlertDescription className="text-red-800 text-sm">
            Please fix the errors below before submitting
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-1">
        <Label>
          Customer <span className="text-gray-400 text-xs">(optional)</span>
        </Label>
        <CustomerCombobox
          customers={customers}
          value={formData.customer_id}
          onValueChange={(value) => handleChange('customer_id', value)}
        />
        <p className="text-xs text-gray-500">Leave empty for quick scheduling</p>
      </div>

      {/* Temp customer fields - only show when no customer selected */}
      {!hasLinkedCustomer && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-3">
          <p className="text-xs text-amber-700 font-medium">Quick Schedule - Add customer details later</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Contact Name</Label>
              <Input
                value={formData.temp_customer_name}
                onChange={(e) => handleChange('temp_customer_name', e?.target?.value || '')}
                placeholder="Customer or contact name"
              />
            </div>
            <div className="space-y-1">
              <Label>Contact Phone</Label>
             <PhoneInput
                value={formData.customer_phone}
                onChange={(value) => handleChange('customer_phone', value || '')}
                onBlur={() => handleBlur('customer_phone')}
              />

            </div>
          </div>
        </div>
      )}

      <div className="space-y-1">
        <Label>
          Job Name <span className="text-red-500">*</span>
        </Label>
        <Input
          value={formData.job_name}
          onChange={(e) => handleChange('job_name', e?.target?.value || '')}
          onBlur={() => handleBlur('job_name')}
          placeholder="e.g., Install New Lock System"
          className={getFieldError('job_name') ? 'border-red-500' : ''}
        />
        {getFieldError('job_name') && (
          <p className="text-sm text-red-600">{getFieldError('job_name')}</p>
        )}
      </div>

      {/* Show customer phone only if customer is linked */}
      {hasLinkedCustomer && (
        <div className="space-y-1">
          <Label>Customer Phone</Label>
          <PhoneInput
            value={formData.customer_phone}
            onChange={(e) => handleChange('customer_phone', e?.target?.value || '')}
            onBlur={() => handleBlur('customer_phone')}
          />
        </div>
      )}

      <div className="space-y-1">
        <Label>
          Job Address <span className="text-red-500">*</span>
        </Label>
        <Input
          value={formData.job_address}
          onChange={(e) => handleChange('job_address', e?.target?.value || '')}
          onBlur={() => handleBlur('job_address')}
          placeholder="Full address"
          className={getFieldError('job_address') ? 'border-red-500' : ''}
        />
        {getFieldError('job_address') && (
          <p className="text-sm text-red-600">{getFieldError('job_address')}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>
            Scheduled Date <span className="text-red-500">*</span>
          </Label>
          <Input
            type="date"
            value={formData.scheduled_date}
            onChange={(e) => handleChange('scheduled_date', e?.target?.value || '')}
            onBlur={() => handleBlur('scheduled_date')}
            className={getFieldError('scheduled_date') ? 'border-red-500' : ''}
          />
          {getFieldError('scheduled_date') && (
            <p className="text-sm text-red-600">{getFieldError('scheduled_date')}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label>
            Scheduled Time <span className="text-red-500">*</span>
          </Label>
          <Input
            type="time"
            value={formData.scheduled_time}
            onChange={(e) => handleChange('scheduled_time', e?.target?.value || '')}
            onBlur={() => handleBlur('scheduled_time')}
            className={getFieldError('scheduled_time') ? 'border-red-500' : ''}
          />
          {getFieldError('scheduled_time') && (
            <p className="text-sm text-red-600">{getFieldError('scheduled_time')}</p>
          )}
        </div>
      </div>

      <div className="space-y-1">
        <Label>Job Description</Label>
        <Textarea
          value={formData.job_nature}
          onChange={(e) => handleChange('job_nature', e?.target?.value || '')}
          placeholder="What work needs to be done?"
          rows={3}
        />
      </div>

      <div className="space-y-1">
        <Label>Status</Label>
        <Select
          value={formData.status}
          onValueChange={(value) => handleChange('status', value)}
        >
          <SelectTrigger className={getFieldError('status') ? 'border-red-500' : ''}>
            <SelectValue placeholder="Select a status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="invoiced">Invoiced</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        {getFieldError('status') && (
          <p className="text-sm text-red-600">{getFieldError('status')}</p>
        )}
      </div>

      <div className="space-y-1">
        <Label>Notes</Label>
        <Textarea
          value={formData.notes}
          onChange={(e) => handleChange('notes', e?.target?.value || '')}
          placeholder="Additional notes..."
          rows={2}
        />
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="flex-1 bg-red-600 hover:bg-red-700"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving...' : job?.id ? 'Update Job' : 'Create Job'}
        </Button>
      </div>
    </form>
  );
};