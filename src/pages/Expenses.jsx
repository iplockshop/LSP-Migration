import React, { useState, useEffect } from "react";
import { api } from "@/api/apiClient"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CurrencyInput } from "@/components/shared/ui/CurrencyInput";
import { Plus, Upload, Receipt } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "../components/shared/ui/Toast";
import { BottomSheet, BottomSheetForm } from "@/components/shared/ui/BottomSheet";

export default function Expenses() {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    expense_date: new Date().toISOString().split('T')[0],
    description: '',
    amount: '',
    category: 'materials',
    linked_job_id: '',
    notes: '',
    status: 'paid'
  });

  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const urlParams = new URLSearchParams(window.location.search);
  const jobIdFromUrl = urlParams.get('jobId');

  const { data: expenses, isLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: () => api.get("/expenses?sort=-expense_date"),
    initialData: [],
  });

  const { data: jobs } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => api.get("/jobs").then(data => Array.isArray(data) ? data : []),
    initialData: [],
  });

  useEffect(() => {
    if (jobIdFromUrl && jobs.length > 0) {
      const job = jobs.find(j => j.id === jobIdFromUrl);
      if (job) {
        setFormData(prev => ({
          ...prev,
          linked_job_id: job.id,
          linked_job_name: job.job_name,
          customer_id: job.customer_id,
          customer_name: job.customer_name
        }));
        setShowForm(true);
      }
    }
  }, [jobIdFromUrl, jobs]);

  const createExpenseMutation = useMutation({
    mutationFn: async (data) => {
      const expense = await api.post("/expenses", data);
      
      if (data.status === 'paid') {
        await api.post("/transactions", {
          type: 'expense',
          amount: data.amount,
          category: data.category,
          description: data.description,
          date: data.expense_date,
          job_id: data.linked_job_id || '',
          job_name: data.linked_job_name || '',
          customer_id: data.customer_id || '',
          customer_name: data.customer_name || '',
          expense_id: expense.id,
          notes: data.notes || '',
          auto_generated: true
        });

        await api.put(`/expenses/${expense.id}`, {
          ...expense,
          transaction_logged: true
        });
      }
      
      return expense;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      success('Expense recorded successfully!');
      setShowForm(false);
      resetForm();
    },
    onError: () => {
      error('Failed to record expense. Please try again.');
    }
  });

  const resetForm = () => {
    setFormData({
      expense_date: new Date().toISOString().split('T')[0],
      description: '',
      amount: '',
      category: 'materials',
      linked_job_id: '',
      notes: '',
      status: 'paid'
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.description || !formData.amount) {
      error('Please fill in all required fields');
      return;
    }

    const selectedJob = jobs.find(j => j.id === formData.linked_job_id);
    
    createExpenseMutation.mutate({
      ...formData,
      amount: parseFloat(formData.amount),
      linked_job_name: selectedJob?.job_name || '',
      customer_id: selectedJob?.customer_id || '',
      customer_name: selectedJob?.customer_name || ''
    });
  };

  const handleUploadReceipt = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        const result = await api.integrations.Core.UploadFile({ file });
        setFormData({ ...formData, receipt_image: result.file_url });
        success('Receipt uploaded successfully!');
      } catch (err) {
        error('Failed to upload receipt. Please try again.');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
          <Button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Expense
          </Button>
        </div>

        <div className="space-y-4">
          {expenses.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Receipt className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500 mb-4">No expenses recorded yet</p>
                <Button onClick={() => setShowForm(true)} className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Record First Expense
                </Button>
              </CardContent>
            </Card>
          ) : (
            expenses.map((expense) => (
              <Card key={expense.id}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-gray-900">{expense.description}</p>
                      <p className="text-sm text-gray-600 mt-1">
                        {expense.linked_job_name && `Job: ${expense.linked_job_name} • `}
                        Category: {expense.category}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(expense.expense_date).toLocaleDateString()}
                      </p>
                    </div>
                    <p className="text-xl font-bold text-red-600">
                      ${expense.amount.toFixed(2)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <BottomSheet
          open={showForm}
          onOpenChange={setShowForm}
          title="Record Expense"
          onSubmit={() => {
            document.getElementById('expense-form').requestSubmit();
          }}
          onCancel={() => {
            setShowForm(false);
            resetForm();
          }}
          submitLabel={createExpenseMutation.isLoading ? 'Saving...' : 'Record Expense'}
          isSubmitting={createExpenseMutation.isLoading}
        >
          <BottomSheetForm id="expense-form" onSubmit={handleSubmit}>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input
                  type="date"
                  value={formData.expense_date}
                  onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Amount *</Label>
                <CurrencyInput
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Description *</Label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="What was this expense for?"
                required
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="materials">Materials</SelectItem>
                    <SelectItem value="labor">Labor</SelectItem>
                    <SelectItem value="equipment">Equipment</SelectItem>
                    <SelectItem value="vehicle">Vehicle</SelectItem>
                    <SelectItem value="insurance">Insurance</SelectItem>
                    <SelectItem value="utilities">Utilities</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="office">Office</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Link to Job (Optional)</Label>
                <Select
                  value={formData.linked_job_id}
                  onValueChange={(value) => setFormData({ ...formData, linked_job_id: value || '' })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select job..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No job</SelectItem>
                    {jobs.map(job => (
                      <SelectItem key={job.id} value={job.id}>
                        {job.job_name} - {job.customer_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Upload Receipt (Optional)</Label>
              <div className="flex gap-2">
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadReceipt}
                  className="flex-1"
                />
                <Upload className="w-5 h-5 text-gray-400 mt-2" />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Additional notes..."
                rows={3}
              />
            </div>
          </BottomSheetForm>
        </BottomSheet>
      </div>
    </div>
  );
}
