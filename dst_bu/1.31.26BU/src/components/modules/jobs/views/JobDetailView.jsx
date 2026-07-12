/**
 * Job Detail View - Pure Presentational Component
 * Displays detailed job information with actions
 */
import AddLineItemModal from "@/components/shared/forms/AddLineItemModal";
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Edit, FileText, Calendar, MapPin, User, XCircle, Package, Phone } from "lucide-react";
import { format, parseISO } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/apiClient";
import { BottomSheet } from "@/components/shared/ui/BottomSheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CurrencyInput } from "@/components/shared/ui/CurrencyInput";
import JobCustomerLinkBanner from "./JobCustomerLinkBanner";

export const JobDetailView = ({
  job,
  customers = [],
  onEdit,
  onDelete,
  onComplete,
  onCreateInvoice,
  onCreateEstimate,
  onCancelJob,
  onCreateTask,
  onCreateOrder,
  isDeleting,
  isCompleting,
  isCancelling,
  isCreatingInvoice,
  onJobUpdated
}) => {
  const queryClient = useQueryClient();
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showAddItemSheet, setShowAddItemSheet] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemFormData, setItemFormData] = useState({
    type: 'service',
    name: '',
    description: '',
    quantity: 1,
    unit: 'hour',
    unit_price: 0,
    taxable: true,
    notes: ''
  });


  // Query job items
const { data: jobItems = [] } = useQuery({
  queryKey: ['job-items', job.id],
  queryFn: () => api.get(`/job-items?job_id=${job.id}`),
  enabled: !!job.id
});

// Query products for selection
const { data: products = [] } = useQuery({
  queryKey: ['products'],
  queryFn: () => api.get("/products"),
  enabled: showAddItemSheet
});

// Query services for selection
const { data: services = [] } = useQuery({
  queryKey: ['services'],
  queryFn: () => api.get("/services"),
  enabled: showAddItemSheet
});

// Create job item mutation
const createItemMutation = useMutation({
  mutationFn: (data) => api.post("/job-items", { ...data, job_id: job.id }),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['job-items', job.id] });
    setShowAddItemSheet(false);
    setEditingItem(null);
    resetItemForm();
  }
});

// Update job item mutation
const updateItemMutation = useMutation({
  mutationFn: ({ id, data }) => api.put(`/job-items/${id}`, data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['job-items', job.id] });
    setShowAddItemSheet(false);
    setEditingItem(null);
    resetItemForm();
  }
});


  // Delete job item mutation
  const deleteItemMutation = useMutation({
   mutationFn: (id) => api.delete(`/job-items/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['job-items', job.id] });
    }
  });

  const resetItemForm = () => {
    setItemFormData({
      type: 'service',
      name: '',
      description: '',
      quantity: 1,
      unit: 'hour',
      unit_price: 0,
      taxable: true,
      notes: ''
    });
  };

  const handleAddItem = () => {
    resetItemForm();
    setEditingItem(null);
    setShowAddItemSheet(true);
  };

  const handleEditItem = (item) => {
    setEditingItem(item);
    setItemFormData({
      type: item.type || 'service',
      name: item.name || '',
      description: item.description || '',
      quantity: item.quantity || 1,
      unit: item.unit || 'hour',
      unit_price: item.unit_price || 0,
      taxable: item.taxable !== false,
      notes: item.notes || ''
    });
    setShowAddItemSheet(true);
  };

  const handleDeleteItem = (itemId) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      deleteItemMutation.mutate(itemId);
    }
  };

  const handleSelectProduct = (productId) => {
    const product = products.find(p => p.id === productId);
    if (product) {
      const priceNumber =
        typeof product.price === "number"
          ? product.price
          : parseFloat(product.price || "0") || 0;

      setItemFormData({
        ...itemFormData,
        type: 'product',
        item_id: product.id,
        name: product.name,
        description: product.description || '',
        unit_price: priceNumber,
        unit: 'piece'
      });
    }
  };

  const handleSelectService = (serviceId) => {
    const service = services.find(s => s.id === serviceId);
    if (service) {
      const rateNumber =
        typeof service.default_rate === "number"
          ? service.default_rate
          : parseFloat(service.default_rate || "0") || 0;

      setItemFormData({
        ...itemFormData,
        type: 'service',
        item_id: service.id,
        name: service.name,
        description: service.description || '',
        unit_price: rateNumber,
        unit: 'hour'
      });
    }
  };

  const handleSubmitItem = (e) => {
    e.preventDefault();
    if (editingItem) {
      updateItemMutation.mutate({ id: editingItem.id, data: itemFormData });
    } else {
      createItemMutation.mutate(itemFormData);
    }
  };

  // Calculate items subtotal
  const itemsSubtotal = jobItems.reduce((sum, item) => {
    return sum + ((item.quantity || 0) * (item.unit_price || 0));
  }, 0);

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-700 border-blue-300';
      case 'in_progress':
        return 'bg-amber-100 text-amber-700 border-amber-300';
      case 'completed':
        return 'bg-green-100 text-green-700 border-green-300';
      case 'invoiced':
        return 'bg-purple-100 text-purple-700 border-purple-300';
      case 'cancelled':
        return 'bg-red-100 text-red-700 border-red-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const isJobCancelled = job.status === 'cancelled';

  // Check if job has temp customer info but no linked customer
  const hasUnlinkedCustomer = !job.customer_id;
  const displayName = job.customer_name || job.temp_customer_name || 'Not assigned';
  const displayPhone = job.customer_phone || job.temp_customer_phone || '';

  return (
    <div className="space-y-6">
      {/* Customer Link Banner - shows if no customer linked */}
      <JobCustomerLinkBanner 
        job={job} 
        customers={customers} 
        onJobUpdated={onJobUpdated}
      />

      {/* Job Details Card */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center mb-2">
            <CardTitle className="text-2xl font-bold text-gray-900">{job.job_name}</CardTitle>
            <Badge className={`${getStatusBadgeClass(job.status)} border`}>
              {job.status.replace(/_/g, ' ')}
            </Badge>
          </div>
          <p className="text-gray-600">Created {format(parseISO(job.created_date), 'MMM d, yyyy h:mm a')}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                <User className="w-4 h-4" /> Customer
              </p>
              <p className={`font-semibold ${hasUnlinkedCustomer ? 'text-amber-700' : 'text-gray-900'}`}>
                {displayName}
                {hasUnlinkedCustomer && <span className="text-xs ml-2 text-amber-600">(not linked)</span>}
              </p>
              {displayPhone && (
                <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
                  <Phone className="w-3.5 h-3.5" /> {displayPhone}
                </p>
              )}
            </div>

            {job.scheduled_date && (
              <div>
                <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                  <Calendar className="w-4 h-4" /> Scheduled Date & Time
                </p>
                <p className="font-semibold text-gray-900">
                  {format(parseISO(job.scheduled_date), 'MMM d, yyyy')}
                  {job.scheduled_time && ` at ${job.scheduled_time}`}
                </p>
              </div>
            )}

            <div>
              <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                <MapPin className="w-4 h-4" /> Location
              </p>
              <p className="font-semibold text-gray-900">{job.job_address}</p>
            </div>
          </div>

          {job.job_nature && (
            <div>
              <p className="text-sm text-gray-600 mb-1">Description</p>
              <p className="text-gray-900">{job.job_nature}</p>
            </div>
          )}

          {job.notes && (
            <div>
              <p className="text-sm text-gray-600 mb-1">Notes</p>
              <p className="text-gray-900">{job.notes}</p>
            </div>
          )}

          {job.completion_time && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-sm text-green-800">
                <strong>Completed:</strong> {format(parseISO(job.completion_time), 'MMM d, yyyy h:mm a')}
              </p>
            </div>
          )}

          {isJobCancelled && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <XCircle className="w-5 h-5 text-red-600" />
                <p className="font-semibold text-red-800">Job Cancelled</p>
              </div>
              <p className="text-sm text-red-700">
                This job has been cancelled and cannot be modified.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Items (Billable) Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-gray-600" />
              Items (Billable)
            </CardTitle>
            {!isJobCancelled && (
              <Button
                size="sm"
                onClick={handleAddItem}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Item
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {jobItems.length === 0 ? (
            <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed">
              <Package className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p>No items added yet</p>
              {!isJobCancelled && (
                <Button onClick={() => setShowAddItemModal(true)}>
                  Add Item
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {jobItems.map((item) => {
                  const lineTotal = (item.quantity || 0) * (item.unit_price || 0);
                  return (
                    <div
                      key={item.id}
                      className="p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-gray-900">{item.name}</h4>
                            <Badge variant="outline" className="text-xs">
                              {item.type === 'product' ? '📦 Product' : '🔧 Service'}
                            </Badge>
                            {item.taxable && (
                              <Badge variant="outline" className="text-xs bg-green-50">
                                Taxable
                              </Badge>
                            )}
                          </div>
                          {item.description && (
                            <p className="text-sm text-gray-600 mb-2">{item.description}</p>
                          )}
                          <div className="flex items-center gap-4 text-sm text-gray-700">
                            <span>
                              <strong>Qty:</strong> {item.quantity}
                              {item.unit && ` ${item.quantity > 1 ? item.unit + 's' : item.unit}`}
                            </span>
                            <span>•</span>
                            <span>
                              <strong>Rate:</strong> ${item.unit_price?.toFixed(2)}
                            </span>
                            <span>•</span>
                            <span className="font-bold text-blue-700">
                              Total: ${lineTotal.toFixed(2)}
                            </span>
                          </div>
                          {item.notes && (
                            <p className="text-xs text-gray-500 mt-2 italic">Note: {item.notes}</p>
                          )}
                        </div>
                        {!isJobCancelled && (
                          <div className="flex gap-2 ml-4">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEditItem(item)}
                              className="text-blue-600 hover:bg-blue-50"
                              title="Edit Item"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteItem(item.id)}
                              className="text-red-600 hover:bg-red-50"
                              title="Delete Item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 pt-4 border-t border-gray-300">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-gray-700">Items Subtotal:</span>
                  <span className="text-2xl font-bold text-blue-700">
                    ${itemsSubtotal.toFixed(2)}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1 text-right">
                  (Excludes tax; final total calculated on invoice)
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      {!isJobCancelled && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-bold text-gray-900">Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              onClick={onEdit}
              variant="outline"
              className="w-full justify-start border-gray-300 hover:bg-gray-50"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit Job Details
            </Button>

            <div className="space-y-2">
              <Button
                onClick={onCreateInvoice}
                disabled={jobItems.length === 0 || isCreatingInvoice}
                className="w-full justify-start bg-green-600 hover:bg-green-700 text-white disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500"
                title={jobItems.length === 0 ? "Add billable items first" : "Create invoice from job items"}
              >
                <FileText className="w-4 h-4 mr-2" />
                {isCreatingInvoice ? 'Creating Invoice...' : 'Create Invoice'}
              </Button>

              {jobItems.length === 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-800 mb-2">
                    💡 <strong>Add items to generate an invoice</strong>
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleAddItem}
                    className="w-full text-blue-600 border-blue-300 hover:bg-blue-100"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Item
                  </Button>
                </div>
              )}
            </div>

            {job.status !== 'completed' && job.status !== 'invoiced' && job.status !== 'cancelled' && (
              <Button
                onClick={() => onComplete(job)}
                disabled={isCompleting}
                className="w-full justify-start bg-green-600 hover:bg-green-700 text-white"
              >
                <Package className="w-4 h-4 mr-2" />
                {isCompleting ? 'Completing...' : 'Mark as Completed'}
              </Button>
            )}

            {job.status !== 'cancelled' && job.status !== 'completed' && job.status !== 'invoiced' && (
              <Button
                onClick={() => setShowCancelDialog(true)}
                disabled={isCancelling}
                variant="outline"
                className="w-full justify-start border-red-300 text-red-600 hover:bg-red-50"
              >
                <XCircle className="w-4 h-4 mr-2" />
                {isCancelling ? 'Cancelling...' : 'Cancel Job'}
              </Button>
            )}

            <Button
              onClick={() => {
                if (confirm('Are you sure you want to delete this job?')) {
                  onDelete(job.id);
                }
              }}
              disabled={isDeleting}
              variant="outline"
              className="w-full justify-start border-red-300 text-red-600 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {isDeleting ? 'Deleting...' : 'Delete Job'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Cancel Job Confirmation Dialog */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <XCircle className="w-5 h-5" />
              Cancel This Job?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p className="font-semibold text-gray-900">
                Are you sure you want to cancel this job?
              </p>
              <p>
                <strong>Job:</strong> {job.job_name}
              </p>
              <p>
                <strong>Customer:</strong> {job.customer_name}
              </p>
              <p className="text-red-600 font-medium mt-3">
                ⚠️ This action cannot be undone. The job status will be changed to "Cancelled" and no further actions can be taken.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No, Keep Job</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onCancelJob();
                setShowCancelDialog(false);
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Yes, Cancel Job
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add/Edit Item Bottom Sheet */}
      {/* OLD JOB ITEM BOTTOM SHEET – DISABLED */}
{/*
      <BottomSheet
        open={showAddItemSheet}
        onOpenChange={setShowAddItemSheet}
        title={editingItem ? "Edit Item" : "Add Item"}
        showFooter={false}
      >
        <form onSubmit={handleSubmitItem} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <Select
              value={itemFormData.type}
              onValueChange={(value) => setItemFormData({ ...itemFormData, type: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="service">Service</SelectItem>
                <SelectItem value="product">Product</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {itemFormData.type === 'product' && products.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Product</label>
              <Select onValueChange={handleSelectProduct}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a product..." />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name} - ${product.price?.toFixed(2)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {itemFormData.type === 'service' && services.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Service</label>
              <Select onValueChange={handleSelectService}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a service..." />
                </SelectTrigger>
                <SelectContent>
                  {services.map((service) => (
                    <SelectItem key={service.id} value={service.id}>
                      {service.name} - ${service.default_rate?.toFixed(2)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <Input
              value={itemFormData.name}
              onChange={(e) => setItemFormData({ ...itemFormData, name: e.target.value })}
              placeholder="Item name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <Textarea
              value={itemFormData.description}
              onChange={(e) => setItemFormData({ ...itemFormData, description: e.target.value })}
              placeholder="Item description"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={itemFormData.quantity}
                onChange={(e) => setItemFormData({ ...itemFormData, quantity: parseFloat(e.target.value) || 0 })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
              <Input
                value={itemFormData.unit}
                onChange={(e) => setItemFormData({ ...itemFormData, unit: e.target.value })}
                placeholder="hour, piece, etc."
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Unit Price *</label>
            <CurrencyInput
              value={itemFormData.unit_price}
              onChange={(e) => setItemFormData({ ...itemFormData, unit_price: e.target.value })}
              required
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="taxable"
              checked={itemFormData.taxable}
              onChange={(e) => setItemFormData({ ...itemFormData, taxable: e.target.checked })}
              className="w-4 h-4"
            />
            <label htmlFor="taxable" className="text-sm font-medium text-gray-700">
              Taxable
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <Textarea
              value={itemFormData.notes}
              onChange={(e) => setItemFormData({ ...itemFormData, notes: e.target.value })}
              placeholder="Additional notes"
              rows={2}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddItemSheet(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              disabled={createItemMutation.isPending || updateItemMutation.isPending}
            >
              {createItemMutation.isPending || updateItemMutation.isPending
                ? 'Saving...'
                : editingItem
                ? 'Update Item'
                : 'Add Item'}
            </Button>
          </div>
        </form>
      </BottomSheet>
*/}

      <AddLineItemModal
        open={showAddItemModal}
        onOpenChange={setShowAddItemModal}
        products={products}
        services={services}
        onAddItem={async (lineItem) => {
          await api.post("/job-items", {
            job_id: job.id,
            item_id: lineItem.product_id || null,
            name: lineItem.product_name,
            description: lineItem.description,
            quantity: lineItem.quantity,
            unit: lineItem.unit,
            unit_price: lineItem.unit_price,
            taxable: lineItem.taxable,
            type: lineItem.unit === "hour" ? "service" : "product"
          });

          queryClient.invalidateQueries({ queryKey: ["job-items", job.id] });
        }}
      />

    </div>
  );
};