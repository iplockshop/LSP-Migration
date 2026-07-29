import React, { useState, useEffect } from 'react';
import { api } from "@/api/apiClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Trash2, X, MapPin } from "lucide-react";
import ProductSelector from "../products/ProductSelector";
import ServiceSelector from "../products/ServiceSelector";
import CustomerCombobox from "../customers/CustomerCombobox";
import AddLineItemModal from "../shared/forms/AddLineItemModal";
import navigationService from "../shared/utils/navigationService";
import { CurrencyInput } from "@/components/shared/ui/CurrencyInput";
import { updateCurrentQuarterTax } from "../utils/salesTaxTracker";
import NumberConfirmationModal from "../shared/ui/NumberConfirmationModal";

function generateInvoiceNumber(existingInvoices) {
  const START = 1000;

  const numbers = [...new Set(
    (existingInvoices || [])
      .map(inv => inv.invoice_number)
      .filter(n => typeof n === 'string' && n.startsWith('INV-'))
      .map(n => Number(n.replace('INV-', '')))
      .filter(n => Number.isInteger(n))
  )];

  const max = numbers.length ? Math.max(...numbers) : START - 1;
  return `INV-${Math.max(max + 1, START)}`;
}

function getAllInvoiceNumbers(invoices) {
  return (invoices || [])
    .filter(inv => inv.invoice_number && typeof inv.invoice_number === 'string')
    .map(inv => inv.invoice_number);
}

function getLastInvoiceNumbers(invoices, count = 3) {
  const sorted = [...(invoices || [])]
    .filter(inv => inv.invoice_number && typeof inv.invoice_number === 'string')
    .sort((a, b) => {
      const numA = parseInt(a.invoice_number.replace('INV-', ''), 10) || 0;
      const numB = parseInt(b.invoice_number.replace('INV-', ''), 10) || 0;
      return numB - numA;
    });
  return sorted.slice(0, count).map(inv => inv.invoice_number);
}

export default function InvoiceForm({ invoice, onSubmit, onCancel }) {
  const [formData, setFormData] = useState(() => ({
    customer_id: '',
    job_location: '',
    date: new Date().toISOString().split('T')[0],
    due_date: '',
    po_number: '',
    items: [],
    tax_rate: 8.625,
    tax_exempt: false,
    status: 'draft',
    notes: '',
    invoice_number: invoice?.invoice_number || '',
    ...(invoice
      ? {
          ...invoice,
          date: invoice.date
            ? new Date(invoice.date).toISOString().split('T')[0]
            : new Date().toISOString().split('T')[0],
          due_date: invoice.due_date
            ? new Date(invoice.due_date).toISOString().split('T')[0]
            : '',
        }
      : {})
  }));

  const [showAddLineItemModal, setShowAddLineItemModal] = useState(false);

  // 👉 Add new job location modal
  const [showAddLocationModal, setShowAddLocationModal] = useState(false);
  const [newLocation, setNewLocation] = useState({ location_name: '', address: '' });

  // 👉 Number confirmation modal state
  const [showNumberModal, setShowNumberModal] = useState(false);
  const [generatedInvoiceNumber, setGeneratedInvoiceNumber] = useState('');
  const [pendingSubmitData, setPendingSubmitData] = useState(null);
  const queryClient = useQueryClient();

  // Mutation to add job location to customer
  const addLocationMutation = useMutation({
    mutationFn: async ({ customerId, locationData }) => {
      const customer = customers.find(c => c.id === customerId);
      const existingLocations = customer?.job_locations || [];
      const updatedLocations = [...existingLocations, {
        ...locationData,
        date_added: new Date().toISOString().split('T')[0]
      }];
      // CHANGED: api.entities.Customer.update → api.put("/customers/:id")
      return api.put(`/customers/${customerId}`, { job_locations: updatedLocations });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setShowAddLocationModal(false);
      setNewLocation({ location_name: '', address: '' });
    }
  });

  const handleAddNewLocation = () => {
    if (!newLocation.location_name.trim() || !newLocation.address.trim()) return;
    addLocationMutation.mutate({
      customerId: formData.customer_id,
      locationData: newLocation
    });
    // Set the new location as selected
    setFormData(prev => ({ ...prev, job_location: newLocation.address }));
  };

  const { data: customers } = useQuery({
    queryKey: ['customers'],
    // CHANGED: api.entities.Customer.list → api.get("/customers")
    queryFn: () => api.get("/customers").then(data => Array.isArray(data) ? data : []),
    initialData: [],
  });

  const { data: products } = useQuery({
    queryKey: ['products'],
    // CHANGED: api.entities.Product.list → api.get("/products")
    queryFn: () => api.get("/products"),
    initialData: [],
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => api.get("/invoices?limit=10000"),
    initialData: [],
  });

  const { data: services } = useQuery({
    queryKey: ['services'],
    // CHANGED: api.entities.Service.list → api.get("/services")
    queryFn: () => api.get("/services"),
    initialData: [],
  });

  // Check for prefill data from job
  useEffect(() => {
    if (!invoice) {
      const prefillData = navigationService.getPrefillData('invoice_prefill');
      if (prefillData) {
        setFormData(prev => ({
          ...prev,
          ...prefillData
        }));
        navigationService.clearPrefillData('invoice_prefill');
      }
    }
  }, [invoice]);

  const selectedCustomer = customers.find(c => c.id === formData.customer_id);
  const jobLocations = selectedCustomer?.job_locations || [];

  // Auto-populate customer details when customer is selected
  useEffect(() => {
    if (selectedCustomer) {
      const addressParts = [
        selectedCustomer.street,
        selectedCustomer.city,
        selectedCustomer.state,
        selectedCustomer.zip
      ].filter(Boolean);
      const fullAddress = addressParts.join(', ');

      // Only update if not editing an existing invoice with a location
      if (!invoice || !formData.job_location) {
        setFormData(prev => ({
          ...prev,
          customer_name: selectedCustomer.payee || '',
          customer_email: selectedCustomer.email || '',
          customer_phone: selectedCustomer.work_phone || selectedCustomer.mobile_phone || '',
          customer_address: fullAddress || '',
          job_location: fullAddress || ''
        }));
      } else if (!formData.customer_address) {
        setFormData(prev => ({
          ...prev,
          customer_address: fullAddress || ''
        }));
      }
    }
  }, [selectedCustomer, invoice]);

  // Invoice number generation is now handled by invoiceService.createInvoice()

  const handleAddLineItem = (lineItem) => {
    setFormData(prev => ({
      ...prev,
      items: [...(prev.items || []), lineItem]
    }));
  };

  const removeItem = (index) => {
    setFormData(prev => ({
      ...prev,
      items: (prev.items || []).filter((_, i) => i !== index)
    }));
  };

  const updateItem = (index, field, value) => {
    const newItems = [...(formData.items || [])];
    if (newItems[index]) {
      newItems[index][field] = value;

      const quantity = parseFloat(newItems[index].quantity || 0) || 0;
      const unitPrice = parseFloat(newItems[index].unit_price || 0) || 0;
      newItems[index].total = parseFloat((quantity * unitPrice).toFixed(2));
    }

    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const subtotal = parseFloat(
    (formData.items || []).reduce((sum, item) => sum + (item.total || 0), 0).toFixed(2)
  );
  const taxAmount = formData.tax_exempt
    ? 0
    : parseFloat((subtotal * ((formData.tax_rate || 0) / 100)).toFixed(2));
  const total = parseFloat((subtotal + taxAmount).toFixed(2));

  const handleSubmit = async (e) => {
    e.preventDefault();

    // For new invoices, show confirmation modal first
    if (!isEditing) {
      const nextNumber = generateInvoiceNumber(invoices);
      const lastNumbers = getLastInvoiceNumbers(invoices, 3);
      
      setGeneratedInvoiceNumber(nextNumber);
      setPendingSubmitData(formData);
      setShowNumberModal(true);
      return;
    }

    await performSubmit(formData);
  };

  const performSubmit = async (data, customInvoiceNumber = null) => {
    const selectedLocation = jobLocations.find(loc => loc.address === data.job_location);
    
    // Auto-save custom location if it doesn't exist
    if (data.job_location && data.customer_id && selectedCustomer) {
      const primaryAddress = [
        selectedCustomer.street,
        selectedCustomer.city,
        selectedCustomer.state,
        selectedCustomer.zip
      ].filter(Boolean).join(', ');
      
      const allExistingAddresses = [
        primaryAddress,
        ...jobLocations.map(loc => loc.address)
      ].filter(Boolean);
      
      const isNewCustomLocation = data.job_location && 
        !allExistingAddresses.includes(data.job_location);
      
      if (isNewCustomLocation) {
        try {
          const updatedLocations = [...jobLocations, {
            location_name: 'Custom Location',
            address: data.job_location,
            date_added: new Date().toISOString().split('T')[0]
          }];
          // CHANGED: api.entities.Customer.update → api.put("/customers/:id")
          await api.put(`/customers/${data.customer_id}`, { 
            job_locations: updatedLocations 
          });
          queryClient.invalidateQueries({ queryKey: ['customers'] });
        } catch (error) {
          console.error('Failed to auto-save location:', error);
        }
      }
    }
    
    const invoiceData = {
      ...data,
      job_location_name: selectedLocation?.location_name || '',
      subtotal,
      tax_amount: taxAmount,
      total
    };

    // Add custom invoice number if provided
    if (customInvoiceNumber) {
      invoiceData.invoice_number = customInvoiceNumber;
    }

    // Submit the invoice
    await onSubmit(invoiceData);
    
    // Update quarterly sales tax tracker in background
    if (!data.tax_exempt && taxAmount > 0) {
      updateCurrentQuarterTax().catch(console.error);
    }
  };

  const handleNumberConfirm = (confirmedNumber) => {
    setShowNumberModal(false);
    if (pendingSubmitData) {
      performSubmit(pendingSubmitData, confirmedNumber);
      setPendingSubmitData(null);
    }
  };

  const handleNumberCancel = () => {
    setShowNumberModal(false);
    setPendingSubmitData(null);
    setGeneratedInvoiceNumber('');
  };

  const isEditing = !!invoice?.invoice_number;

  // 🗑 Delete invoice (only if unpaid)
  const handleDeleteInvoice = async () => {
    if (!invoice?.id) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this? This action cannot be undone."
    );
    if (!confirmed) return;

    try {
      // CHANGED: api.entities.Invoice.delete → api.delete("/invoices/:id")
      await api.delete(`/invoices/${invoice.id}`);
      alert("Invoice deleted successfully");
      if (onCancel) onCancel(); // go back to list
    } catch (error) {
      console.error("Failed to delete invoice", error);
      alert(`Failed to delete invoice: ${error.message}`);
    }
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-2xl font-bold text-gray-900">
            {invoice ? 'Edit Invoice' : 'Create Invoice'}
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="w-5 h-5" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ======= TOP FIELDS ======= */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Customer (Bill To) *</Label>
              <CustomerCombobox
                customers={customers}
                value={formData.customer_id}
                onValueChange={(value) => {
                  setFormData(prev => ({
                    ...prev,
                    customer_id: value,
                    customer_name: '',
                    customer_email: '',
                    customer_phone: '',
                    customer_address: '',
                    job_location: ''
                  }));
                }}
              />
              {selectedCustomer && (
                <div className="text-sm text-gray-600 mt-2 p-3 bg-gray-50 rounded-lg">
                  <p className="font-semibold text-gray-900">{selectedCustomer.payee}</p>
                  {selectedCustomer.street && <p>{selectedCustomer.street}</p>}
                  {(selectedCustomer.city || selectedCustomer.state || selectedCustomer.zip) && (
                    <p>
                      {[selectedCustomer.city, selectedCustomer.state, selectedCustomer.zip]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Job Location *</Label>
              <Select
                value={formData.job_location}
                onValueChange={(value) => setFormData({ ...formData, job_location: value })}
                disabled={!formData.customer_id}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      formData.customer_id ? "Select job location" : "Select customer first"
                    }
                  />
                </SelectTrigger>
                <SelectContent className="max-h-[300px] z-[9999]">
                  {selectedCustomer &&
                    (selectedCustomer.street ||
                      selectedCustomer.city ||
                      selectedCustomer.state ||
                      selectedCustomer.zip) && (
                      <SelectItem
                        value={[
                          selectedCustomer.street,
                          selectedCustomer.city,
                          selectedCustomer.state,
                          selectedCustomer.zip
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      >
                        Primary Address:{" "}
                        {[
                          selectedCustomer.street,
                          selectedCustomer.city,
                          selectedCustomer.state,
                          selectedCustomer.zip
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </SelectItem>
                    )}
                  {jobLocations.map((location, index) => (
                    <SelectItem key={`${location.address}-${index}`} value={location.address}>
                      {location.location_name ? `${location.location_name}: ` : ''}
                      {location.address}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formData.customer_id && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddLocationModal(true)}
                  className="mt-2 text-blue-600"
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Add New Location
                </Button>
              )}
            </div>

            <div className="space-y-2">
              <Label>Invoice Date *</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e?.target?.value || '' })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Due Date</Label>
              <Input
                type="date"
                value={formData.due_date || ''}
                onChange={(e) => setFormData({ ...formData, due_date: e?.target?.value || '' })}
              />
            </div>

            <div className="space-y-2">
              <Label>P.O. Number</Label>
              <Input
                value={formData.po_number || ''}
                onChange={(e) => setFormData({ ...formData, po_number: e?.target?.value || '' })}
                placeholder="Optional"
              />
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ======= LINE ITEMS ======= */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-lg font-semibold">Line Items</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowAddLineItemModal(true)}
                className="text-blue-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Line Item
              </Button>
            </div>

            {/* Mobile/desktop item cards */}
            <div className="space-y-3">
              {(formData.items || []).map((item, index) => (
                <div key={index} className="p-4 bg-gray-50 rounded-lg border">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        {item.is_custom ? (
                          <Input
                            type="text"
                            value={item.product_name || ''}
                            onChange={(e) => updateItem(index, 'product_name', e?.target?.value || '')}
                            placeholder="Item name"
                            className="font-semibold text-gray-900 mb-1"
                          />
                        ) : (
                          <p className="font-semibold text-gray-900">
                            {item.product_name || 'No Product Selected'}
                          </p>
                        )}
                        {item.is_custom ? (
                          <Textarea
                            value={item.description || ''}
                            onChange={(e) => updateItem(index, 'description', e?.target?.value || '')}
                            placeholder="Item description (optional)"
                            className="text-sm text-gray-600 mt-1"
                            rows={2}
                          />
                        ) : (
                          <Input
                            type="text"
                            value={item.description || ''}
                            onChange={(e) => updateItem(index, 'description', e?.target?.value || '')}
                            placeholder="Item description"
                            className="text-sm text-gray-600 mt-1"
                          />
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(index)}
                        className="text-red-500 -mt-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs text-gray-600">Qty</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.quantity ?? ''}
                          onChange={(e) =>
                            updateItem(
                              index,
                              'quantity',
                              parseFloat(e?.target?.value || '0') || 0
                            )
                          }
                          className="h-12 text-lg font-semibold text-center"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-gray-600">Rate</Label>
                        <CurrencyInput
                          value={item.unit_price ?? ''}
                          onChange={(value) => {
                            const numeric = typeof value === 'number' ? value : parseFloat(value) || 0;
                            updateItem(index, 'unit_price', numeric);
                          }}
                          className="h-12 text-lg font-semibold"
                          disabled={false}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-gray-600">Total</Label>
                        <div className="h-12 flex items-center justify-center bg-blue-50 rounded-md border border-blue-200">
                          <span className="text-lg font-bold text-blue-700">
                            ${(item.total || 0).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {(!formData.items || formData.items.length === 0) && (
                <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed">
                  <p>No items added yet</p>
                  <Button
                    type="button"
                    variant="link"
                    onClick={() => setShowProductSelectorModal(true)}
                    className="text-blue-600 mt-2"
                  >
                    Add your first item
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Add Line Item Modal */}
          <AddLineItemModal
            open={showAddLineItemModal}
            onOpenChange={setShowAddLineItemModal}
            products={products}
            services={services}
            onAddItem={handleAddLineItem}
          />

          {/* Add New Job Location Modal */}
          <Dialog open={showAddLocationModal} onOpenChange={setShowAddLocationModal}>
            <DialogContent className="sm:max-w-md z-[10000]">
              <DialogHeader>
                <DialogTitle>Add New Job Location</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Location Name *</Label>
                  <Input
                    value={newLocation.location_name}
                    onChange={(e) => setNewLocation({ ...newLocation, location_name: e?.target?.value || '' })}
                    placeholder="e.g., Main Office, Building A"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Full Address *</Label>
                  <Textarea
                    value={newLocation.address}
                    onChange={(e) => setNewLocation({ ...newLocation, address: e?.target?.value || '' })}
                    placeholder="Enter full address"
                    rows={2}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowAddLocationModal(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleAddNewLocation}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={!newLocation.location_name.trim() || !newLocation.address.trim()}
                >
                  Save Location
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Number Confirmation Modal */}
          <NumberConfirmationModal
            open={showNumberModal}
            onOpenChange={setShowNumberModal}
            documentType="invoice"
            generatedNumber={generatedInvoiceNumber}
            lastNumbers={getLastInvoiceNumbers(invoices, 3)}
            allNumbers={getAllInvoiceNumbers(invoices)}
            onConfirm={handleNumberConfirm}
            onCancel={handleNumberCancel}
          />

          {/* Totals */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 space-y-3">
            <div className="flex justify-between items-center text-lg">
              <span className="font-medium text-gray-700">Subtotal</span>
              <span className="font-semibold text-gray-900">${subtotal.toFixed(2)}</span>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="tax_exempt"
                checked={formData.tax_exempt}
                onChange={(e) =>
                  setFormData({ ...formData, tax_exempt: e.target.checked })
                }
                className="w-5 h-5"
              />
              <Label htmlFor="tax_exempt" className="text-sm cursor-pointer">
                Tax Exempt
              </Label>
            </div>

            {!formData.tax_exempt && (
              <div className="flex justify-between items-center text-lg">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-700">Tax</span>
                  <Input
                    type="number"
                    step="0.001"
                    min="0"
                    value={formData.tax_rate || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        tax_rate: parseFloat(e?.target?.value || '0') || 0
                      })
                    }
                    className="w-24 h-10 text-center font-semibold"
                  />
                  <span>%</span>
                </div>
                <span className="font-semibold text-gray-900">
                  ${taxAmount.toFixed(2)}
                </span>
              </div>
            )}

            <div className="border-t-2 border-blue-200 pt-3 flex justify-between items-center">
              <span className="text-xl font-bold text-gray-900">Total</span>
              <span className="text-2xl font-bold text-blue-600">
                ${total.toFixed(2)}
              </span>
            </div>

            {invoice && invoice.amount_paid > 0 && (
              <>
                <div className="flex justify-between items-center text-lg pt-2 border-t">
                  <span className="font-medium text-green-700">Amount Paid</span>
                  <span className="font-semibold text-green-600">
                    ${invoice.amount_paid.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xl font-bold text-gray-900">Balance Due</span>
                  <span className="text-2xl font-bold text-red-600">
                    {(total - invoice.amount_paid).toFixed(2)}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e?.target?.value || '' })}
              placeholder="Additional notes..."
              rows={3}
            />
          </div>

          <div className="flex gap-3 pt-4">
            {/* Delete button only in edit mode, only if status is not paid */}
            {invoice?.id && invoice.status !== 'paid' && (
              <Button
                type="button"
                variant="outline"
                onClick={handleDeleteInvoice}
                className="flex-1 border-red-500 text-red-600 hover:bg-red-50"
              >
                Delete Invoice
              </Button>
            )}
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-orange-600 hover:bg-orange-700">
              {isEditing ? 'Update' : 'Create'} Invoice
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
