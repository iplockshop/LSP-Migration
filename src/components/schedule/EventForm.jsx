import React, { useState } from "react";
import { api } from "@/api/apiClient";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { X } from "lucide-react";
import { format } from "date-fns";
import CustomerCombobox from "../customers/CustomerCombobox";

export default function EventForm({ eventType, time, date, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    customer_id: '',
    customer_name: '',
    project_id: '',
    alarm_enabled: false,
    alarm_minutes_before: 15,
    notes: ''
  });

  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: () => api.get("/customers").then(data => Array.isArray(data) ? data : []),
    initialData: [],
  });

  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get("/projects").then(res => res.data),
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
      ...formData,
      type: eventType
    });
  };

  const getEventTitle = () => {
    switch (eventType) {
      case 'reminder': return 'Set Up Reminder';
      case 'estimate': return 'Schedule Estimate';
      case 'job': return 'Schedule Job';
      case 'event': return 'Add Event';
      default: return 'Add Event';
    }
  };

  return (
    <Card className="border-0">
      <CardHeader className="border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-bold">{getEventTitle()}</CardTitle>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="w-5 h-5" />
          </Button>
        </div>
        <p className="text-sm text-gray-600 mt-2">
          {format(date, 'EEEE, MMMM d, yyyy')} at {time}
        </p>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Title *</Label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder={`Enter ${eventType} title`}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Add details..."
              rows={3}
            />
          </div>

          {(eventType === 'job' || eventType === 'estimate') && (
            <>
              <div className="space-y-2">
                <Label>Client</Label>
                <CustomerCombobox
                  customers={customers}
                  value={formData.customer_id}
                  onValueChange={(value) => setFormData({ ...formData, customer_id: value })}
                />
              </div>

              <div className="space-y-2">
                <Label>Link to Project (Optional)</Label>
                <Select
                  value={formData.project_id}
                  onValueChange={(value) => setFormData({ ...formData, project_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>None</SelectItem>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          <div className="border-t pt-4">
            <div className="flex items-center gap-2 mb-3">
              <Checkbox
                id="alarm_enabled"
                checked={formData.alarm_enabled}
                onCheckedChange={(checked) => setFormData({ ...formData, alarm_enabled: checked })}
              />
              <Label htmlFor="alarm_enabled" className="cursor-pointer font-semibold">
                Set Alarm
              </Label>
            </div>

            {formData.alarm_enabled && (
              <div className="ml-6 space-y-2">
                <Label>Remind me before</Label>
                <Select
                  value={String(formData.alarm_minutes_before)}
                  onValueChange={(value) => setFormData({ ...formData, alarm_minutes_before: parseInt(value) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5 minutes before</SelectItem>
                    <SelectItem value="15">15 minutes before</SelectItem>
                    <SelectItem value="30">30 minutes before</SelectItem>
                    <SelectItem value="60">1 hour before</SelectItem>
                    <SelectItem value="120">2 hours before</SelectItem>
                    <SelectItem value="1440">1 day before</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Additional notes..."
              rows={2}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-red-600 hover:bg-red-700">
              Save Event
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
