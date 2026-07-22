import React, { useState } from "react";
import { api } from "@/api/apiClient";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import CustomerCombobox from "../customers/CustomerCombobox";

export default function ReminderForm({ time, date, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    title: '',
    dateTime: `${format(date, 'yyyy-MM-dd')}T${time}`,
    customer_id: '',
    customer_name: '',
    description: '',
    team_member: ''
  });

  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: () => api.get("/customers").then(data => Array.isArray(data) ? data : []),
    initialData: [],
  });

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get("/users").then(res => res.data),
    initialData: [],
  });

  const selectedCustomer = customers.find(c => c.id === formData.customer_id);

  React.useEffect(() => {
    if (selectedCustomer) {
      setFormData(prev => ({
        ...prev,
        customer_name: selectedCustomer.payee || ''
      }));
    }
  }, [selectedCustomer]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      type: 'reminder',
      title: formData.title,
      description: formData.description,
      customer_id: formData.customer_id,
      customer_name: formData.customer_name,
      notes: `Team Member: ${formData.team_member || 'Unassigned'}`
    });
  };

  return (
    <div className="py-4">
      <h3 className="text-xl font-bold text-gray-900 mb-4 px-4">Set Up a New Reminder</h3>
      <form onSubmit={handleSubmit} className="space-y-4 px-4">
        <div className="space-y-2">
          <Label>Reminder Title *</Label>
          <Input
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Enter reminder title"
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
          <Label>Associated Client (Optional)</Label>
          <CustomerCombobox
            customers={customers}
            value={formData.customer_id}
            onValueChange={(value) => setFormData({ ...formData, customer_id: value })}
          />
        </div>

        <div className="space-y-2">
          <Label>Description/Notes</Label>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Add reminder details..."
            rows={4}
          />
        </div>

        <div className="space-y-2">
          <Label>Team Member (Optional)</Label>
          <select
            value={formData.team_member}
            onChange={(e) => setFormData({ ...formData, team_member: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="">Select team member</option>
            {users.map((user) => (
              <option key={user.id} value={user.full_name}>
                {user.full_name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" className="flex-1 bg-yellow-500 hover:bg-yellow-600">
            Set Reminder
          </Button>
        </div>
      </form>
    </div>
  );
}
