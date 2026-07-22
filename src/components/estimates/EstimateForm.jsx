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
import NumberConfirmationModal from "../shared/ui/NumberConfirmationModal";

function generateEstimateNumber(existingEstimates) {
  const START = 500;

  const numbers = [...new Set(
    (existingEstimates || [])
      .map(e => e.estimate_number)
      .filter(n => typeof n === 'string' && n.startsWith('EST-'))
      .map(n => Number(n.replace('EST-', '')))
      .filter(n => Number.isInteger(n))
  )];

  const max = numbers.length ? Math.max(...numbers) : START - 1;
  return `EST-${Math.max(max + 1, START)}`;
}

function getAllEstimateNumbers(estimates) {
  return (estimates || [])
    .filter(est => est.estimate_number && typeof est.estimate_number === 'string')
    .map(est => est.estimate_number);
}

function getLastEstimateNumbers(estimates, count = 3) {
  const sorted = [...(estimates || [])]
    .filter(est => est.estimate_number && typeof est.estimate_number === 'string')
    .sort((a, b) => {
      const numA = parseInt(a.estimate_number.replace('EST-', ''), 10) || 0;
      const numB = parseInt(b.estimate_number.replace('EST-', ''), 10) || 0;
      return numB - numA;
    });
  return sorted.slice(0, count).map(est => est.estimate_number);
}

export default function EstimateForm({ estimate, onSubmit, onCancel }) {
  const queryClient = useQueryClient();
    const { data: estimates = [] } = useQuery({
    queryKey: ['estimates'],
    queryFn: async () => {
  const res = await api.get('/quotes?limit=10000');
  return Array.isArray(res) ? res : res?.data || [];
},

  });

  // -----------------------------
  // FORM STATE
  // -----------------------------
  const [formData, setFormData] = useState(() => ({
    customer_id: '',
    job_location: '',
    date: new Date().toISOString().split('T')[0],
    valid_until: '',
    po_number: '',
    items: [],
    tax_rate: 8.625,
    tax_exempt: false,
    notes: '',
    ...(estimate
      ? {
          ...estimate,
          date: estimate.date
            ? new Date(estimate.date).toISOString().split('T')[0]
            : new Date().toISOString().split('T')[0],
          valid_until: estimate.valid_until
            ? new Date(estimate.valid_until).toISOString().split('T')[0]
            : '',
          items: (estimate.items || []).map(item => ({
            ...item,
            is_custom: item.product_id === '_CUSTOM'
          }))
        }
      : {})
  }));

  const [showAddLineItemModal, setShowAddLineItemModal] = useState(false);

  // New job location modal
  const [showAddLocationModal, setShowAddLocationModal] = useState(false);
  const [newLocation, setNewLocation] = useState({ location_name: '', address: '' });

  // Number confirmation modal state
  const [showNumberModal, setShowNumberModal] = useState(false);
  const [generatedEstimateNumber, setGeneratedEstimateNumber] = useState('');
  const [pendingSubmitData, setPendingSubmitData] = useState(null);

  // -----------------------------
  // QUERIES
  // -----------------------------
  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: () => api.get("/customers").then(data => Array.isArray(data) ? data : []),
  });

  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.get("/products"),
  });

const { data: servicesResponse } = useQuery({
  queryKey: ['services'],
  queryFn: () => api.get("/services"),
});

// 👇 THIS IS THE KEY LINE
const services = Array.isArray(servicesResponse)
  ? servicesResponse
  : servicesResponse?.data || [];

  // -----------------------------
  // PREFILL FROM NAVIGATION
  // -----------------------------
  useEffect(() => {
    if (!estimate) {
      const prefillData = navigationService.getPrefillData('estimate_prefill');
      if (prefillData) {
        setFormData(prev => ({
          ...prev,
          ...prefillData
        }));
        navigationService.clearPrefillData('estimate_prefill');
      }
    }
  }, [estimate]);

  // -----------------------------
  // CUSTOMER / JOB LOCATIONS
  // -----------------------------
  const selectedCustomer = customers.find(c => c.id === formData.customer_id);

  const jobLocations =
  selectedCustomer?.job_locations ||
  selectedCustomer?.jobLocations ||
  [];

const selectedJobLocation =
  typeof formData.job_location === 'string' &&
  formData.job_location.startsWith('loc-')
    ? jobLocations[Number(formData.job_location.replace('loc-', ''))]
    : null;


  // When customer changes, auto-fill address & contact
 useEffect(() => {
  if (!selectedCustomer) return;

  const addressParts = [
    selectedCustomer.street,
    selectedCustomer.city,
    selectedCustomer.state,
    selectedCustomer.zip
  ].filter(Boolean);

  const fullAddress = addressParts.join(', ');

  setFormData(prev => {
    // 🔒 DO NOT override if user already picked a location
    if (prev.job_location) return prev;

    return {
      ...prev,
      customer_name: selectedCustomer.payee || '',
      customer_email: selectedCustomer.email || '',
      customer_phone:
        selectedCustomer.work_phone || selectedCustomer.mobile_phone || '',
      customer_address: fullAddress || '',
      job_location: 'primary' // ⬅️ IMPORTANT (see bug #2)
    };
  });
}, [selectedCustomer]);

  // -----------------------------
  // ADD LOCATION MUTATION
  // -----------------------------
  const addLocationMutation = useMutation({
    mutationFn: async ({ customerId, locationData }) => {
      const customer = customers.find(c => c.id === customerId);
      const existingLocations = customer?.jobLocations || [];
      const updatedLocations = [
        ...existingLocations,
        {
          ...locationData,
          date_added: new Date().toISOString().split('T')[0]
        }
      ];

      // send camelCase jobLocations → Worker maps to job_locations in DB
      return api.put(`/customers/${customerId}`, { jobLocations: updatedLocations });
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
    // Set new location as selected
    setFormData(prev => ({ ...prev, job_location: newLocation.address }));
  };

  // -----------------------------
  // LINE ITEMS
  // -----------------------------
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

  // -----------------------------
  // TOTALS
  // -----------------------------
  const subtotal = parseFloat(
    (formData.items || []).reduce((sum, item) => sum + (item.total || 0), 0).toFixed(2)
  );
  const taxAmount = formData.tax_exempt
    ? 0
    : parseFloat((subtotal * ((formData.tax_rate || 0) / 100)).toFixed(2));
  const total = parseFloat((subtotal + taxAmount).toFixed(2));

  // -----------------------------
  // SUBMIT
  // -----------------------------
  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    // For new estimates, show confirmation modal first
    if (!isEditing) {
      const nextNumber = generateEstimateNumber(estimates);
      const lastNumbers = getLastEstimateNumbers(estimates, 3);
      
      setGeneratedEstimateNumber(nextNumber);
      setPendingSubmitData(formData);
      setShowNumberModal(true);
      return;
    }

    await performSubmit(formData);
  };

  const performSubmit = async (data, customEstimateNumber = null) => {
    const selectedLocation = selectedJobLocation;

    // Auto-save custom job location (same logic as invoices)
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

      const isNewCustomLocation =
        data.job_location &&
        !allExistingAddresses.includes(data.job_location);

      if (isNewCustomLocation) {
        try {
          const updatedLocations = [
            ...jobLocations,
            {
              location_name: 'Custom Location',
              address: data.job_location,
              date_added: new Date().toISOString().split('T')[0]
            }
          ];

          await api.put(`/customers/${data.customer_id}`, {
            jobLocations: updatedLocations
          });

          queryClient.invalidateQueries({ queryKey: ['customers'] });
        } catch (error) {
          console.error('Failed to auto-save location:', error);
        }
      }
    }

      const {
        status,          // ❌ remove status from payload
        ...restFormData  // ✅ keep everything else
      } = formData;

const estimateData = {
  ...restFormData,
 job_location:
  selectedLocation?.address ||
  data.customer_address ||
  '',
job_location_name:
  selectedLocation?.location_name || '',

  items: data.items || [],
  subtotal,
  tax_amount: taxAmount,
  total
};
    // Add custom estimate number if provided
    if (customEstimateNumber) {
      estimateData.estimate_number = customEstimateNumber;
    } else if (!isEditing && !data.estimate_number) {
      estimateData.estimate_number = generateEstimateNumber(estimates);
    }

    await onSubmit(estimateData);
  };

  // -----------------------------
  // DELETE
  // -----------------------------
  const handleDeleteEstimate = async () => {
    if (!estimate?.id) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this? This action cannot be undone."
    );
    if (!confirmed) return;

    try {
      await api.delete(`/estimates/${estimate.id}`);
      alert("Estimate deleted successfully");
      if (onCancel) onCancel();
    } catch (error) {
      console.error("Failed to delete estimate", error);
      alert(`Failed to delete estimate: ${error.message}`);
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
    setGeneratedEstimateNumber('');
  };

  const isEditing = !!estimate?.id;

  // ------------------------------------------------------------------
  // RENDER
  // ------------------------------------------------------------------
  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-2xl font-bold text-gray-900">
            {isEditing ? "Edit Estimate" : "Create Estimate"}
          </CardTitle>
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onCancel}
            >
              <X className="w-5 h-5" />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ===== TOP FIELDS ===== */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* Customer */}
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

            {/* Job Location */}
            <div className="space-y-2">
              <Label>Job Location *</Label>
              <Select
                value={formData.job_location}
                onValueChange={(value) => setFormData(prev => ({ ...prev, job_location: value }))}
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
                    <SelectItem key={index} value={`loc-${index}`}>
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

            {/* Dates */}
            <div className="space-y-2">
              <Label>Estimate Date *</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData(prev => ({ ...prev, date: e?.target?.value || '' }))}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Valid Until</Label>
              <Input
                type="date"
                value={formData.valid_until || ''}
                onChange={(e) =>
                  setFormData(prev => ({ ...prev, valid_until: e?.target?.value || '' }))
                }
              />
            </div>

            {/* PO Number */}
            <div className="space-y-2">
              <Label>P.O. Number</Label>
              <Input
                value={formData.po_number || ''}
                onChange={(e) =>
                  setFormData(prev => ({ ...prev, po_number: e?.target?.value || '' }))
                }
                placeholder="Optional"
              />
            </div>

      {/* Status */}
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
              >      
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="declined">Declined</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ===== LINE ITEMS ===== */}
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
                            onChange={(e) =>
                              updateItem(index, 'product_name', e?.target?.value || '')
                            }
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
                            onChange={(e) =>
                              updateItem(index, 'description', e?.target?.value || '')
                            }
                            placeholder="Item description (optional)"
                            className="text-sm text-gray-600 mt-1"
                            rows={2}
                          />
                        ) : (
                          <Input
                            type="text"
                            value={item.description || ''}
                            onChange={(e) =>
                              updateItem(index, 'description', e?.target?.value || '')
                            }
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
                            const numeric =
                              typeof value === 'number' ? value : parseFloat(value) || 0;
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
                    onClick={() => setShowAddLineItemModal(true)}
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
                    onChange={(e) =>
                      setNewLocation(prev => ({
                        ...prev,
                        location_name: e?.target?.value || ''
                      }))
                    }
                    placeholder="e.g., Main Office, Building A"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Full Address *</Label>
                  <Textarea
                    value={newLocation.address}
                    onChange={(e) =>
                      setNewLocation(prev => ({
                        ...prev,
                        address: e?.target?.value || ''
                      }))
                    }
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
                  disabled={
                    !newLocation.location_name.trim() || !newLocation.address.trim()
                  }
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
            documentType="estimate"
            generatedNumber={generatedEstimateNumber}
            lastNumbers={getLastEstimateNumbers(estimates, 3)}
            allNumbers={getAllEstimateNumbers(estimates)}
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
                  setFormData(prev => ({ ...prev, tax_exempt: e.target.checked }))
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
                      setFormData(prev => ({
                        ...prev,
                        tax_rate: parseFloat(e?.target?.value || '0') || 0
                      }))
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
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea
              value={formData.notes || ''}
              onChange={(e) =>
                setFormData(prev => ({ ...prev, notes: e?.target?.value || '' }))
              }
              placeholder="Additional notes..."
              rows={3}
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            {isEditing && (
              <Button
                type="button"
                variant="outline"
                onClick={handleDeleteEstimate}
                className="flex-1 border-red-500 text-red-600 hover:bg-red-50"
              >
                Delete Estimate
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-orange-600 hover:bg-orange-700"
            >
              {isEditing ? "Update" : "Create"} Estimate
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
