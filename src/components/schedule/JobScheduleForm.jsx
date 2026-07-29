import React, { useState } from "react";
import { api } from "@/api/apiClient";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import CustomerCombobox from "../customers/CustomerCombobox";

export default function JobScheduleForm({ time, date, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    customer_id: '',
    customer_name: '',
    jobName: '',
    startDateTime: `${format(date, 'yyyy-MM-dd')}T${time}`,
    endDateTime: '',
    jobLocation: '',
    assignedCrew: [],
    jobDescription: ''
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
        jobLocation: fullAddress || ''
      }));
    }
  }, [selectedCustomer]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      type: 'job',
      title: `${formData.jobName} - ${formData.customer_name}`,
      description: `Location: ${formData.jobLocation}\nCrew: ${formData.assignedCrew.join(', ')}\nDescription: ${formData.jobDescription}`,
      customer_id: formData.customer_id,
      customer_name: formData.customer_name,
      notes: formData.jobDescription
    });
  };

  return (
    <div className="py-4">
      <h3 className="text-xl font-bold text-gray-900 mb-4 px-4">Schedule Job</h3>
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
          <Label>Job Name/Title *</Label>
          <Input
            value={formData.jobName}
            onChange={(e) => setFormData({ ...formData, jobName: e.target.value })}
            placeholder="e.g., Commercial Lock Replacement"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Start Date & Time *</Label>
            <Input
              type="datetime-local"
              value={formData.startDateTime}
              onChange={(e) => setFormData({ ...formData, startDateTime: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>End Date & Time</Label>
            <Input
              type="datetime-local"
              value={formData.endDateTime}
              onChange={(e) => setFormData({ ...formData, endDateTime: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Job Location/Address *</Label>
          <Input
            value={formData.jobLocation}
            onChange={(e) => setFormData({ ...formData, jobLocation: e.target.value })}
            placeholder="Auto-fills from client"
            required
          />
        </div>

        <div className="space-y-2">
          <Label>Assigned Crew/Team *</Label>
          <select
            multiple
            value={formData.assignedCrew}
            onChange={(e) => setFormData({ 
              ...formData, 
              assignedCrew: Array.from(e.target.selectedOptions, option => option.value)
            })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md h-32"
            required
          >
            {users.map((user) => (
              <option key={user.id} value={user.full_name}>
                {user.full_name}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500">Hold Ctrl/Cmd to select multiple</p>
        </div>

        <div className="space-y-2">
          <Label>Job Description & Scope</Label>
          <Textarea
            value={formData.jobDescription}
            onChange={(e) => setFormData({ ...formData, jobDescription: e.target.value })}
            placeholder="Detailed job description..."
            rows={4}
          />
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" className="flex-1 bg-orange-500 hover:bg-orange-600">
            Schedule Job
          </Button>
        </div>
      </form>
    </div>
  );
}
