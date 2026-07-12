import React, { useState } from 'react';
import api from "@/api/apiClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Edit2, X, MapPin } from "lucide-react";
import { format } from "date-fns";

export default function JobLocationsTab({ customer, onUpdate }) {
  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [formData, setFormData] = useState({
    location_name: '',
    address: '',
    contact_person: '',
    contact_phone: '',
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
  });

  const resetForm = () => {
    setFormData({
      location_name: '',
      address: '',
      contact_person: '',
      contact_phone: '',
      notes: '',
      date_added: new Date().toISOString().split('T')[0]
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const existingLocations = customer.job_locations || [];
    
    let updatedLocations;
    if (editingIndex !== null) {
      updatedLocations = [...existingLocations];
      updatedLocations[editingIndex] = formData;
    } else {
      updatedLocations = [...existingLocations, formData];
    }

    updateMutation.mutate({ job_locations: updatedLocations });
  };

  const handleEdit = (location, index) => {
    setFormData(location);
    setEditingIndex(index);
    setShowForm(true);
  };

  const handleDelete = (index) => {
    if (confirm('Are you sure you want to delete this location?')) {
      const updatedLocations = customer.job_locations.filter((_, i) => i !== index);
      updateMutation.mutate({ job_locations: updatedLocations });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-900 text-lg">Job Locations</h3>
        <Button
          onClick={() => {
            resetForm();
            setEditingIndex(null);
            setShowForm(true);
          }}
          size="sm"
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Location
        </Button>
      </div>

      {showForm && (
        <Card className="border-slate-200">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold text-slate-900">
                  {editingIndex !== null ? 'Edit Location' : 'New Location'}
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
                  <Label>Location Name *</Label>
                  <Input
                    value={formData.location_name}
                    onChange={(e) => setFormData({ ...formData, location_name: e.target.value })}
                    placeholder="e.g., Building A, Main Office"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Contact Phone</Label>
                  <Input
                    value={formData.contact_phone}
                    onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Address *</Label>
                <Input
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Full address"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>On-Site Contact Person</Label>
                <Input
                  value={formData.contact_person}
                  onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                  placeholder="Name of on-site contact"
                />
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Special instructions, access codes, etc."
                  rows={3}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowForm(false);
                    setEditingIndex(null);
                    resetForm();
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">
                  {editingIndex !== null ? 'Update' : 'Add'} Location
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {(!customer.job_locations || customer.job_locations.length === 0) ? (
        <div className="text-center py-12 text-slate-500 border border-dashed border-slate-300 rounded-lg">
          <MapPin className="w-12 h-12 mx-auto mb-3 text-slate-400" />
          <p>No job locations added yet</p>
          <p className="text-sm mt-1">Click "Add Location" to get started</p>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="font-semibold">Location Name</TableHead>
                <TableHead className="font-semibold">Address</TableHead>
                <TableHead className="font-semibold">Contact</TableHead>
                <TableHead className="font-semibold">Phone</TableHead>
                <TableHead className="font-semibold">Date Added</TableHead>
                <TableHead className="font-semibold text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customer.job_locations.map((location, index) => (
                <TableRow key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  <TableCell className="font-medium">{location.location_name}</TableCell>
                  <TableCell>{location.address}</TableCell>
                  <TableCell>{location.contact_person || '-'}</TableCell>
                  <TableCell>{location.contact_phone || '-'}</TableCell>
                  <TableCell>{format(new Date(location.date_added), 'M/d/yyyy')}</TableCell>
                  <TableCell>
                    <div className="flex justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(location, index)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(index)}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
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