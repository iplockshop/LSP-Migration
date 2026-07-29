
/**
 * Calendar Item Form Component
 * Comprehensive form for creating and editing calendar items
 */

import React, { useState, useEffect } from 'react';
import { api } from "@/api/apiClient"; // <-- replaced base44
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Package, AlertCircle, CheckCircle, Calendar } from "lucide-react";
import { useToast } from "../shared/ui/Toast";
import CustomerCombobox from "../customers/CustomerCombobox";
import { format, addHours } from "date-fns";
import { CurrencyInput } from "@/components/shared/ui/CurrencyInput";

const parseOrderSubtasks = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

export default function TaskForm({ task, onSubmit, onCancel }) {
  const { error } = useToast();

  const [formData, setFormData] = useState({
    title: '',
    task_type: 'general',
    customer_id: '',
    customer_name: '',
    job_id: '',
    job_name: '',
    description: '',
    start_time: '',
    end_time: '',
    due_date: '',
    priority: 'medium',
    notes: '',
    order_subtasks: []
  });

  const [timeValidationError, setTimeValidationError] = useState('');

  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: () => api.get("/customers").then(data => Array.isArray(data) ? data : []),
    initialData: [],
  });

  const { data: jobs = [] } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => api.get("/jobs").then(data => Array.isArray(data) ? data : []),
    initialData: [],
  });


  // Initialize form with task data if editing
  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || '',
        task_type: task.task_type || 'general',
        customer_id: task.customer_id || '',
        customer_name: task.customer_name || '',
        job_id: task.job_id || '',
        job_name: task.job_name || '',
        description: task.description || '',
        start_time: task.start_time ? format(new Date(task.start_time), "yyyy-MM-dd'T'HH:mm") : '',
        end_time: task.end_time ? format(new Date(task.end_time), "yyyy-MM-dd'T'HH:mm") : '',
        due_date: task.due_date || '',
        priority: task.priority || 'medium',
        notes: task.notes || '',
        order_subtasks: parseOrderSubtasks(task.order_subtasks)
      });
    }
  }, [task]);

  // Auto-calculate End Time when Start Time changes (1 hour later) and End Time is not set
  useEffect(() => {
    if (formData.start_time && !formData.end_time) {
      const startDate = new Date(formData.start_time);
      const calculatedEndTime = addHours(startDate, 1);
      setFormData(prev => ({
        ...prev,
        end_time: format(calculatedEndTime, "yyyy-MM-dd'T'HH:mm")
      }));
    }
  }, [formData.start_time, formData.end_time]); // Added formData.end_time to dependency array to prevent infinite loop if end_time is cleared manually

  // Update customer name when customer is selected
  useEffect(() => {
    const selectedCustomer = customers.find(c => c.id === formData.customer_id);
    if (selectedCustomer) {
      setFormData(prev => ({
        ...prev,
        customer_name: selectedCustomer.payee || selectedCustomer.customer_name || ''
      }));
    }
  }, [formData.customer_id, customers]);

  // Update job name when job is selected
  useEffect(() => {
    const selectedJob = jobs.find(j => j.id === formData.job_id);
    if (selectedJob) {
      setFormData(prev => ({
        ...prev,
        job_name: selectedJob.job_name || '',
        customer_id: selectedJob.customer_id || prev.customer_id,
        customer_name: selectedJob.customer_name || prev.customer_name
      }));
    }
  }, [formData.job_id, jobs]);

  // Add validation when times change
  useEffect(() => {
    setTimeValidationError('');
    
    if (formData.start_time && !formData.end_time) {
      setTimeValidationError('End Time is required when Start Time is set');
    } else if (formData.start_time && formData.end_time) {
      const startDate = new Date(formData.start_time);
      const endDate = new Date(formData.end_time);
      
      if (endDate <= startDate) {
        setTimeValidationError('End Time must be later than Start Time');
      }
    }
  }, [formData.start_time, formData.end_time]);

  const handleAddOrderSubtask = () => {
    setFormData(prev => ({
      ...prev,
      order_subtasks: [
        ...parseOrderSubtasks(prev.order_subtasks),
        {
          item_name: '',
          vendor: '',
          expected_delivery_date: '',
          cost: 0,
          status: 'ordered',
          paid: false,
          order_date: new Date().toISOString().split('T')[0],
          notes: ''
        }
      ]
    }));
  };

  const handleRemoveOrderSubtask = (index) => {
    setFormData(prev => ({
      ...prev,
      order_subtasks: parseOrderSubtasks(prev.order_subtasks).filter((_, i) => i !== index)
    }));
  };

  const handleUpdateOrderSubtask = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      order_subtasks: parseOrderSubtasks(prev.order_subtasks).map((subtask, i) =>
        i === index ? { ...subtask, [field]: value } : subtask
      )
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      error('Please enter an item title');
      return;
    }

    // Validate time fields
    if (formData.start_time && !formData.end_time) {
      error('End Time is required when Start Time is set');
      return;
    }

    if (formData.start_time && formData.end_time) {
      const startDate = new Date(formData.start_time);
      const endDate = new Date(formData.end_time);
      
      if (endDate <= startDate) {
        error('End Time must be later than Start Time');
        return;
      }
    }

    const orderSubtasks = parseOrderSubtasks(formData.order_subtasks);

    if (formData.task_type === 'order' && orderSubtasks.length === 0) {
      error('Please add at least one order item');
      return;
    }

    if (formData.task_type === 'order') {
      for (let i = 0; i < orderSubtasks.length; i++) {
        const subtask = orderSubtasks[i];
        // Ensure cost is a number before checking
        const parsedCost = parseFloat(subtask.cost);
        if (!subtask.item_name || !subtask.vendor || isNaN(parsedCost) || parsedCost <= 0) {
          error(`Please complete all required fields for order item ${i + 1}`);
          return;
        }
      }
    }

    // Convert datetime-local to ISO strings
    const submitData = { ...formData, order_subtasks: orderSubtasks };
    if (submitData.start_time) {
      submitData.start_time = new Date(submitData.start_time).toISOString();
    }
    if (submitData.end_time) {
      submitData.end_time = new Date(submitData.end_time).toISOString();
    }

    onSubmit(submitData);
  };

  const getItemTypeIcon = (type) => {
    const icons = {
      general: '📋',
      order: '📦',
      reminder: '⏰',
      follow_up: '📞'
    };
    return icons[type] || '📋';
  };

  const filteredJobs = jobs.filter(j => 
    !formData.customer_id || j.customer_id === formData.customer_id
  );

  const orderSubtasks = parseOrderSubtasks(formData.order_subtasks);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Item Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          {getItemTypeIcon(formData.task_type)}
          Item Information
        </h3>

        <div className="space-y-2">
          <Label className="text-base">
            Item Type <span className="text-red-500">*</span>
          </Label>
          <Select
            value={formData.task_type}
            onValueChange={(value) => setFormData({ ...formData, task_type: value })}
          >
            <SelectTrigger className="h-12">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="general">📋 General Task</SelectItem>
              <SelectItem value="order">📦 Order/Purchase</SelectItem>
              <SelectItem value="reminder">⏰ Reminder</SelectItem>
              <SelectItem value="follow_up">📞 Follow-up</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-base">
            Title <span className="text-red-500">*</span>
          </Label>
          <Input
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g., Order new lock cylinders"
            required
            className="h-12 text-base"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-base">Customer</Label>
            <CustomerCombobox
              customers={customers}
              value={formData.customer_id}
              onValueChange={(value) => setFormData({ ...formData, customer_id: value })}
              className="h-12"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-base">Linked Job</Label>
            <Select
              value={formData.job_id}
              onValueChange={(value) => setFormData({ ...formData, job_id: value })}
            >
              <SelectTrigger className="h-12">
                <SelectValue placeholder="Select job (optional)..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>No linked job</SelectItem>
                {filteredJobs.map(job => (
                  <SelectItem key={job.id} value={job.id}>
                    {job.job_name} - {job.customer_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-base">Description</Label>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Describe the item..."
            rows={3}
            className="text-base"
          />
        </div>

        {/* Start Time and End Time Fields with Validation */}
        <div className={`border rounded-lg p-4 ${timeValidationError ? 'bg-red-50 border-red-300' : 'bg-blue-50 border-blue-200'}`}>
          <h4 className={`font-semibold mb-3 flex items-center gap-2 ${timeValidationError ? 'text-red-900' : 'text-blue-900'}`}>
            <Calendar className="w-5 h-5" />
            Schedule (Optional)
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-base">Start Time</Label>
              <Input
                type="datetime-local"
                value={formData.start_time}
                onChange={(e) => {
                  const newStartTime = e.target.value;
                  let calculatedEndTime = formData.end_time; // Keep existing end_time if user manually set it

                  // Only auto-calculate if start time is set and end time is empty
                  if (newStartTime && !formData.end_time) {
                    const startDate = new Date(newStartTime);
                    calculatedEndTime = format(addHours(startDate, 1), "yyyy-MM-dd'T'HH:mm");
                  } else if (newStartTime && formData.end_time && new Date(formData.end_time) <= new Date(newStartTime)) {
                     // If start time is after or same as end time, and end time was previously set,
                     // recalculate end time to be 1 hour after new start time to make it valid.
                    const startDate = new Date(newStartTime);
                    calculatedEndTime = format(addHours(startDate, 1), "yyyy-MM-dd'T'HH:mm");
                  }
                  
                  setFormData(prev => ({ 
                    ...prev, 
                    start_time: newStartTime,
                    end_time: calculatedEndTime
                  }));
                }}
                className={`h-12 text-base ${timeValidationError ? 'border-red-300' : ''}`}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-base">
                End Time
                {formData.start_time && <span className="text-red-500 ml-1">*</span>}
              </Label>
              <Input
                type="datetime-local"
                value={formData.end_time}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                className={`h-12 text-base ${timeValidationError ? 'border-red-300' : ''}`}
                required={!!formData.start_time}
              />
              {formData.start_time && !timeValidationError && (
                <p className="text-xs text-blue-600 mt-1">Auto-set to 1 hour after start</p>
              )}
            </div>
          </div>
          
          {timeValidationError ? (
            <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {timeValidationError}
            </p>
          ) : (
            <p className="text-xs text-blue-600 mt-2">
              💡 Use Start/End Time for specific scheduled events. Leave empty for general tasks.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-base">Due Date (for tasks without times)</Label>
            <Input
              type="date"
              value={formData.due_date}
              onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              className="h-12 text-base"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-base">Priority</Label>
            <Select
              value={formData.priority}
              onValueChange={(value) => setFormData({ ...formData, priority: value })}
            >
              <SelectTrigger className="h-12">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">🟢 Low Priority</SelectItem>
                <SelectItem value="medium">🟡 Medium Priority</SelectItem>
                <SelectItem value="high">🔴 High Priority</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-base">Additional Notes</Label>
          <Textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Any additional notes..."
            rows={2}
            className="text-base"
          />
        </div>
      </div>

      {/* Order Subtasks - Only shown for Order type */}
      {formData.task_type === 'order' && (
        <div className="space-y-4 border-t pt-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-600" />
              Order Items
            </h3>
            <Button
              type="button"
              onClick={handleAddOrderSubtask}
              variant="outline"
              size="sm"
              className="h-10"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Item
            </Button>
          </div>

          {orderSubtasks.length === 0 ? (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
              <Package className="w-12 h-12 text-blue-400 mx-auto mb-3" />
              <p className="text-blue-800 font-medium mb-2">No order items yet</p>
              <p className="text-sm text-blue-600 mb-4">
                Add items you need to order for this task
              </p>
              <Button
                type="button"
                onClick={handleAddOrderSubtask}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add First Item
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {orderSubtasks.map((subtask, index) => (
                <Card key={index} className="border-l-4 border-blue-500">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base font-semibold">
                        Order Item #{index + 1}
                      </CardTitle>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveOrderSubtask(index)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm">
                          Item Name <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          value={subtask.item_name}
                          onChange={(e) => handleUpdateOrderSubtask(index, 'item_name', e.target.value)}
                          placeholder="e.g., Deadbolt Lock"
                          required
                          className="h-11"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm">
                          Vendor <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          value={subtask.vendor}
                          onChange={(e) => handleUpdateOrderSubtask(index, 'vendor', e.target.value)}
                          placeholder="e.g., ABC Supply"
                          required
                          className="h-11"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm">
                          Cost <span className="text-red-500">*</span>
                        </Label>
                        <CurrencyInput
                          value={subtask.cost || ''}
                          onChange={(e) => handleUpdateOrderSubtask(index, 'cost', e.target.value)}
                          required
                          className="h-11"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm">Order Date</Label>
                        <Input
                          type="date"
                          value={subtask.order_date}
                          onChange={(e) => handleUpdateOrderSubtask(index, 'order_date', e.target.value)}
                          className="h-11"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm">Expected Delivery</Label>
                        <Input
                          type="date"
                          value={subtask.expected_delivery_date}
                          onChange={(e) => handleUpdateOrderSubtask(index, 'expected_delivery_date', e.target.value)}
                          className="h-11"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm">Status</Label>
                        <Select
                          value={subtask.status}
                          onValueChange={(value) => handleUpdateOrderSubtask(index, 'status', value)}
                        >
                          <SelectTrigger className="h-11">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ordered">📦 Ordered</SelectItem>
                            <SelectItem value="received">✅ Received</SelectItem>
                            <SelectItem value="cancelled">❌ Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm">Payment Status</Label>
                        <div className="flex items-center h-11">
                          <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-50 transition-colors">
                            <input
                              type="checkbox"
                              checked={subtask.paid}
                              onChange={(e) => handleUpdateOrderSubtask(index, 'paid', e.target.checked)}
                              className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="font-medium text-gray-900">
                              {subtask.paid ? '✅ Paid' : '⏳ Unpaid'}
                            </span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {subtask.paid && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="flex items-start gap-2">
                          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-green-800">
                              Payment Recorded
                            </p>
                            <p className="text-xs text-green-600 mt-1">
                              An expense will be automatically created when this item is saved
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label className="text-sm">Notes</Label>
                      <Textarea
                        value={subtask.notes}
                        onChange={(e) => handleUpdateOrderSubtask(index, 'notes', e.target.value)}
                        placeholder="Additional notes about this order..."
                        rows={2}
                        className="text-sm"
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {orderSubtasks.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-blue-800">
                    Total Order Value: ${orderSubtasks.reduce((sum, s) => sum + (parseFloat(s.cost) || 0), 0).toFixed(2)}
                  </p>
                  <p className="text-xs text-blue-600 mt-1">
                    {orderSubtasks.filter(s => s.paid).length} of {orderSubtasks.length} items marked as paid
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Form Actions */}
      <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t">
        <Button 
          type="button" 
          variant="outline" 
          onClick={onCancel} 
          className="flex-1 h-12 text-base"
        >
          Cancel
        </Button>
        <Button 
          type="submit" 
          className="flex-1 h-12 text-base bg-blue-600 hover:bg-blue-700"
        >
          {task ? 'Update Item' : 'Create Item'}
        </Button>
      </div>
    </form>
  );
}
