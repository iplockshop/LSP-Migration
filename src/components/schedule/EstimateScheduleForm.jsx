import React, { useState } from "react";
import { api } from "@/api/apiClient";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import CustomerCombobox from "../customers/CustomerCombobox";

export default function EstimateScheduleForm({ time, date, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    customer_id: '',
    customer_name: '',
    serviceAddress: '',
    dateTime: `${format(date, 'yyyy-MM-dd')}T${time}`,
    estimateType: '',
    assignedTo: '',
    notes: ''
  });

  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: () => api.get("/customers").then(data => Array.isArray(data) ? data : []),
    initialData: [],
  });

  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get("/users").then(res => res.data),
    initialData: [],
  });

  const selectedCustomer = customers.find(c => c.id === formData.customer_id);

  React.useEffect(() => {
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
        customer_name: selectedCustomer.payee || '',
        serviceAddress: fullAddress || ''
      }));
    }
  }, [selectedCustomer]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      type: 'estimate',
      title: `${formData.estimateType || 'Estimate'} - ${formData.customer_name}`,
      description: `Service Address: ${formData.serviceAddress}\nAssigned To: ${formData.assignedTo}\nNotes: ${formData.notes}`,
      customer_id: formData.customer_id,
      customer_name: formData.customer_name,
      notes: formData.notes
    });
  };

  return (
    <div className="py-4">
      <h3 className="text-xl font-bold text-gray-900 mb-4 px-4">Schedule Estimate</h3>
      <form onSubmit={handleSubmit} className="space-y-4 px-4">
        <div className="space-y-2">
          <Label>Client Name *</Label>
          <CustomerCombobox
            customers={customers}
            value={formData.customer_id}
            onValueChange={(value) => setFormData({ ...formData, customer_id: value })}
          />
        </div>

        <div className="space-y-2">
          <Label>Service Address *</Label>
          <Input
            value={formData.serviceAddress}
            onChange={(e) => setFormData({ ...formData, serviceAddress: e.target.value })}
            placeholder="Auto-fills from client"
            required
          />
        </div>

        <div className="space-y-2">
          <Label>Date & Time *</Label>
          <Input
            type="datetime-local"
            value={formData.dateTime}
            onChange={(e) => setFormData({ ...formData, dateTime: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label>Estimate Type/Title *</Label>
          <Input
            value={formData.estimateType}
            onChange={(e) => setFormData({ ...formData, estimateType: e.target.value })}
            placeholder="e.g., Lock Installation Estimate"
            required
          />
        </div>

        <div className="space-y-2">
          <Label>Assigned Team Member *</Label>
          <select
            value={formData.assignedTo}
            onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
            required
          >
            <option value="">Select team member</option>
            {users.map((user) => (
              <option key={user.id} value={user.full_name}>
                {user.full_name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label>Notes for Estimator</Label>
          <Textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Special instructions or details..."
            rows={4}
          />
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" className="flex-1 bg-blue-500 hover:bg-blue-600">
            Schedule Estimate
          </Button>
        </div>
      </form>
    </div>
  );
}
