import React, { useState } from 'react';
import api from "@/api/apiClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Plus, Trash2, Edit2, X, Key as KeyIcon } from "lucide-react";
import { format } from "date-fns";
import { safeJsonArray } from "@/lib/utils";

export default function KeyCodesTab({ customer, onUpdate, invoices }) {
  // ✅ NORMALIZE ONCE — D1 returns JSON-string arrays
  const keyCodes = safeJsonArray(customer?.key_codes);

  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [formData, setFormData] = useState({
    invoice_id: '',
    invoice_number: '',
    details: '',
    code_value: '',
    location: '',
    notes: '',
    date_added: new Date().toISOString().split('T')[0]
  });

  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: (data) => api.put(`/customers/${customer.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setShowForm(false);
      setEditingIndex(null);
      resetForm();
      if (onUpdate) onUpdate();
    },
    onError: (error) => {
      console.error('Failed to save key code:', error);
      alert('Failed to save key code: ' + (error?.message || 'Unknown error'));
    },
  });

  const resetForm = () => {
    setFormData({
      invoice_id: '',
      invoice_number: '',
      details: '',
      code_value: '',
      location: '',
      notes: '',
      date_added: new Date().toISOString().split('T')[0]
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const selectedInvoice = invoices?.find(
      inv => inv.id === formData.invoice_id
    );

    const dataToSave = {
      ...formData,
      invoice_id: formData.invoice_id === 'none' ? '' : formData.invoice_id,
      invoice_number: selectedInvoice?.invoice_number || ''
    };

    let updatedCodes;
    if (editingIndex !== null) {
      updatedCodes = [...keyCodes];
      updatedCodes[editingIndex] = dataToSave;
    } else {
      updatedCodes = [...keyCodes, dataToSave];
    }

    updateMutation.mutate({ key_codes: JSON.stringify(updatedCodes) });
  };

  const handleEdit = (code, index) => {
    setFormData(code);
    setEditingIndex(index);
    setShowForm(true);
  };

  const handleDelete = (index) => {
    if (confirm('Are you sure you want to delete this key code?')) {
      const updatedCodes = keyCodes.filter((_, i) => i !== index);
      updateMutation.mutate({ key_codes: JSON.stringify(updatedCodes) });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-900 text-lg">
          Access Codes & Passwords
        </h3>
        <Button
          onClick={() => {
            resetForm();
            setEditingIndex(null);
            setShowForm(true);
          }}
          size="sm"
          className="bg-orange-600 hover:bg-orange-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Key Code
        </Button>
      </div>

      {showForm && (
        <Card className="border-slate-200">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold text-slate-900">
                  {editingIndex !== null ? 'Edit Key Code' : 'New Key Code'}
                </h4>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setShowForm(false);
                    setEditingIndex(null);
                    resetForm();
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Link to Invoice/Job</Label>
                  <Select
                    value={formData.invoice_id}
                    onValueChange={(value) => {
                      const selectedInvoice = (invoices || []).find(inv => inv.id === value);
                      setFormData({
                        ...formData,
                        invoice_id: value === 'none' ? '' : value,
                        invoice_number: selectedInvoice?.invoice_number || ''
                      });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select invoice (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>

                      {(invoices || [])
                        .filter(inv => inv.customer_id === customer.id)
                        .map((invoice) => (
                          <SelectItem
                            key={invoice.id}
                            value={invoice.id}
                          >
                            {invoice.invoice_number} — {invoice.date ? format(new Date(invoice.date), "M/d/yyyy") : '—'}
                          </SelectItem>
                        ))}

                    </SelectContent>

                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input
                    value={formData.location}
                    onChange={(e) =>
                      setFormData({ ...formData, location: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Details *</Label>
                <Input
                  required
                  value={formData.details}
                  onChange={(e) =>
                    setFormData({ ...formData, details: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Key Code / Password *</Label>
                <Input
                  required
                  className="font-mono"
                  value={formData.code_value}
                  onChange={(e) =>
                    setFormData({ ...formData, code_value: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Additional Notes</Label>
                <Textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowForm(false);
                    setEditingIndex(null);
                    resetForm();
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 bg-orange-600" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? 'Saving...' : `${editingIndex !== null ? 'Update' : 'Add'} Key Code`}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {keyCodes.length === 0 ? (
        <div className="text-center py-12 text-slate-500 border border-dashed border-slate-300 rounded-lg">
          <KeyIcon className="w-12 h-12 mx-auto mb-3 text-slate-400" />
          <p>No key codes or passwords stored yet</p>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Invoice</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {keyCodes.map((code, index) => (
                <TableRow key={index}>
                  <TableCell>{code.invoice_number || '-'}</TableCell>
                  <TableCell>{code.details}</TableCell>
                  <TableCell className="font-mono text-orange-600">
                    {code.code_value}
                  </TableCell>
                  <TableCell>{code.location || '-'}</TableCell>
                  <TableCell>
                    {code.date_added ? format(new Date(code.date_added), 'M/d/yyyy') : '—'}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleEdit(code, index)}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(index)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
