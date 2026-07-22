
import React, { useState, useEffect } from 'react';
import { api } from "@/api/apiClient";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup } from "@/components/ui/select"; // Added SelectGroup
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, X, Check, ChevronsUpDown } from "lucide-react";

// Imports for CustomerCombobox & ProductSelector
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";
import { cn } from "@/lib/utils"; // Assuming you have a cn utility for tailwind-merge

// Imports for Quick Create Modals
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";


// CustomerCombobox component (Enhanced with onQuickCreate prop)
function CustomerCombobox({ customers, value, onValueChange, onQuickCreate }) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const selectedCustomer = customers.find((customer) => customer.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          {value
            ? selectedCustomer
              ? selectedCustomer.payee || `${selectedCustomer.first_name || ''} ${selectedCustomer.last_name || ''}`.trim() || 'Unnamed Customer'
              : "Select customer..."
            : "Select customer..."}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0 z-[9999]"> {/* Added z-index to ensure it's above other elements */}
        <Command>
          <CommandInput
            placeholder="Search customer..."
            value={searchTerm}
            onValueChange={setSearchTerm}
          />
          <CommandEmpty>No customer found.</CommandEmpty>
          <CommandGroup className="max-h-60 overflow-y-auto"> {/* Added max-h and overflow for scrollability */}
            {customers.map((customer) => {
              const customerName = customer.payee || `${customer.first_name || ''} ${customer.last_name || ''}`.trim() || 'Unnamed Customer';
              return (
                <CommandItem
                  key={customer.id}
                  value={customerName} // Use customerName for search filtering
                  onSelect={() => {
                    onValueChange(customer.id === value ? "" : customer.id);
                    setOpen(false);
                    setSearchTerm(""); // Clear search term after selection
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === customer.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {customerName}
                </CommandItem>
              );
            })}
          </CommandGroup>
          {onQuickCreate && (
            <div className="border-t p-2">
              <Button
                variant="ghost"
                className="w-full justify-start text-primary"
                onClick={() => {
                  setOpen(false); // Close combobox
                  onQuickCreate(); // Trigger quick create action
                }}
              >
                <Plus className="mr-2 h-4 w-4" /> Create New Customer
              </Button>
            </div>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ProductSelector component (NEW - Defined within this file for functionality)
function ProductSelector({ products, value, onValueChange, onQuickCreate }) {
  return (
    <Select
      value={value}
      onValueChange={onValueChange}
    >
      <SelectTrigger>
        <SelectValue placeholder="Select product" />
      </SelectTrigger>
      <SelectContent className="max-h-60 overflow-y-auto"> {/* Added max-h and overflow for scrollability */}
        <SelectGroup>
          {products.map((product) => (
            <SelectItem key={product.id} value={product.id}>
              {product.name} - ${product.price}
            </SelectItem>
          ))}
        </SelectGroup>
        {onQuickCreate && (
          <div className="border-t p-2">
            <Button
              variant="ghost"
              className="w-full justify-start text-primary"
              onClick={(e) => {
                e.stopPropagation(); // Prevent Select from closing immediately
                onQuickCreate();
              }}
            >
              <Plus className="mr-2 h-4 w-4" /> Create New Product
            </Button>
          </div>
        )}
      </SelectContent>
    </Select>
  );
}


export default function QuoteForm({ quote, onSubmit, onCancel }) {
  const [formData, setFormData] = useState(quote || {
    customer_id: '',
    job_location: '',
    date: new Date().toISOString().split('T')[0],
    valid_until: '',
    items: [],
    tax_rate: 8.625,
    tax_exempt: false,
    status: 'draft',
    notes: '',
    project_id: ''
  });

 const { data: customers } = useQuery({
  queryKey: ['customers'],
  queryFn: () => api.get("/customers").then(data => Array.isArray(data) ? data : []),
  initialData: [],
});

const { data: products } = useQuery({
  queryKey: ['products'],
  queryFn: () => api.get("/products").then(res => res.data),
  initialData: [],
});

const { data: projects } = useQuery({
  queryKey: ['projects'],
  queryFn: () => api.get("/projects").then(res => res.data),
  initialData: [],
});


  const selectedCustomer = customers.find(c => c.id === formData.customer_id);
  const jobLocations = selectedCustomer?.job_locations || [];

  // State for quick-create modals
  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false);
  const [showCreateProductModal, setShowCreateProductModal] = useState(false);
  const [showCreateProjectModal, setShowCreateProjectModal] = useState(false);

  // Auto-populate customer details when customer is selected
  useEffect(() => {
    if (selectedCustomer && !quote) {
      // Build full address from customer fields
      const addressParts = [
        selectedCustomer.street,
        selectedCustomer.city,
        selectedCustomer.state,
        selectedCustomer.zip
      ].filter(Boolean); // Filter out any falsy values (null, undefined, '')
      const fullAddress = addressParts.join(', ');

      setFormData(prev => ({
        ...prev,
        customer_name: selectedCustomer.payee || '', // Use payee as customer name
        customer_email: selectedCustomer.email || '',
        customer_phone: selectedCustomer.work_phone || selectedCustomer.mobile_phone || '',
        customer_address: fullAddress || '',
        job_location: fullAddress || '' // Default job location to primary address
      }));
    } else if (!selectedCustomer && formData.customer_id !== '') {
      // Clear customer related fields if customer is deselected/not found
      setFormData(prev => ({
        ...prev,
        customer_name: '',
        customer_email: '',
        customer_phone: '',
        customer_address: '',
        job_location: '' // Clear job location as well
      }));
    }
  }, [selectedCustomer, quote, formData.customer_id]);


  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { product_name: '', description: '', quantity: 1, unit_price: 0, total: 0 }]
    }));
  };

  const removeItem = (index) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const updateItem = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index][field] = value;
    
    if (field === 'quantity' || field === 'unit_price') {
      newItems[index].total = (newItems[index].quantity || 0) * (newItems[index].unit_price || 0);
    }
    
    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const selectProduct = (index, productId) => {
    const product = products.find(p => p.id === productId);
    if (product) {
      const newItems = [...formData.items];
      newItems[index].product_name = product.name;
      newItems[index].description = product.description || '';
      newItems[index].unit_price = product.price;
      if (newItems[index].quantity === 0) newItems[index].quantity = 1;
      newItems[index].total = newItems[index].quantity * product.price;
      setFormData(prev => ({ ...prev, items: newItems }));
    }
  };

  const subtotal = formData.items.reduce((sum, item) => sum + (item.total || 0), 0);
  const taxAmount = formData.tax_exempt ? 0 : subtotal * ((formData.tax_rate || 0) / 100);
  const total = subtotal + taxAmount;

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const quoteNumber = quote?.quote_number || `QUO-${Date.now()}`;
    
    // Get the selected job location details if one is selected
    const selectedLocation = jobLocations.find(loc => loc.address === formData.job_location);
    
    onSubmit({
      ...formData,
      quote_number: quoteNumber,
      job_location: formData.job_location || formData.customer_address || '', // Ensure job_location is sent, defaulting to customer_address
      job_location_name: selectedLocation?.location_name || '',
      subtotal,
      tax_amount: taxAmount,
      total
    });
  };

  // Handlers for quick-create actions (placeholders for now)
  const handleQuickCreateCustomer = () => {
    setShowCreateCustomerModal(true);
    console.log("Quick create customer clicked!");
  };

  const handleQuickCreateProduct = () => {
    setShowCreateProductModal(true);
    console.log("Quick create product clicked!");
  };

  const handleQuickCreateProject = () => {
    setShowCreateProjectModal(true);
    console.log("Quick create project clicked!");
  };


  return (
    <Card className="border-slate-200 shadow-lg">
      <CardHeader className="border-b border-slate-200">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-bold text-slate-900">
            {quote ? 'Edit Quote' : 'Create Quote'}
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="w-5 h-5" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Customer *</Label>
              <CustomerCombobox
                customers={customers}
                value={formData.customer_id}
                onValueChange={(value) => setFormData({ ...formData, customer_id: value, job_location: '' })}
                onQuickCreate={handleQuickCreateCustomer} // Pass quick create handler
              />
            </div>

            <div className="space-y-2">
              <Label>Job Location</Label>
              <Select
                value={formData.job_location}
                onValueChange={(value) => setFormData({ ...formData, job_location: value })}
                disabled={!formData.customer_id}
              >
                <SelectTrigger>
                  <SelectValue placeholder={formData.customer_id ? "Select job location" : "Select customer first"} />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto"> {/* Added max-h and overflow for scrollability */}
                  {selectedCustomer && (selectedCustomer.street || selectedCustomer.city || selectedCustomer.state || selectedCustomer.zip) && (
                    <SelectItem value={[selectedCustomer.street, selectedCustomer.city, selectedCustomer.state, selectedCustomer.zip].filter(Boolean).join(', ')}>
                      Primary Address: {[selectedCustomer.street, selectedCustomer.city, selectedCustomer.state, selectedCustomer.zip].filter(Boolean).join(', ')}
                    </SelectItem>
                  )}
                  {jobLocations.map((location, index) => (
                    <SelectItem key={index} value={location.address}>
                      {location.location_name}: {location.address}
                    </SelectItem>
                  ))}
                  {/* No quick create for job locations as they are derived from customers */}
                </SelectContent>
              </Select>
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
                <SelectContent className="max-h-60 overflow-y-auto"> {/* Added max-h and overflow for scrollability */}
                  <SelectItem value={null}>None</SelectItem>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                  <div className="border-t p-2">
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-primary"
                      onClick={(e) => {
                        e.stopPropagation(); // Prevent Select from closing immediately
                        handleQuickCreateProject();
                      }}
                    >
                      <Plus className="mr-2 h-4 w-4" /> Create New Project
                    </Button>
                  </div>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Quote Date *</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Valid Until</Label>
              <Input
                type="date"
                value={formData.valid_until}
                onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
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
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="declined">Declined</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-lg font-semibold">Items</Label>
              <Button type="button" onClick={addItem} variant="outline" size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add Item
              </Button>
            </div>

            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[250px]">Product/Service</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-[100px]">Qty</TableHead>
                    <TableHead className="w-[120px]">Price</TableHead>
                    <TableHead className="w-[120px]">Total</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {formData.items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <ProductSelector
                          products={products}
                          value={products.find(p => p.name === item.product_name)?.id || ''}
                          onValueChange={(productId) => selectProduct(index, productId)}
                          onQuickCreate={handleQuickCreateProduct} // Pass quick create handler
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={item.description}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                          placeholder="Description"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value))}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unit_price}
                          onChange={(e) => updateItem(index, 'unit_price', parseFloat(e.target.value))}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold">${item.total.toFixed(2)}</div>
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeItem(index)}
                        >
                          <Trash2 className="w-4 h-4 text-rose-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {formData.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-slate-500 py-8">
                        No items added. Click "Add Item" to start.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex justify-end">
            <div className="w-64 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Subtotal:</span>
                <span className="font-semibold">${subtotal.toFixed(2)}</span>
              </div>
              
              <div className="flex items-center gap-2 py-2">
                <Checkbox
                  id="tax_exempt"
                  checked={formData.tax_exempt}
                  onCheckedChange={(checked) => setFormData({ ...formData, tax_exempt: checked })}
                />
                <label htmlFor="tax_exempt" className="text-sm text-slate-600 cursor-pointer">
                  Tax Exempt
                </label>
              </div>

              {!formData.tax_exempt && (
                <>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600">Tax Rate (%):</span>
                    <Input
                      type="number"
                      step="0.001"
                      min="0"
                      max="100"
                      value={formData.tax_rate}
                      onChange={(e) => setFormData({ ...formData, tax_rate: parseFloat(e.target.value) || 0 })}
                      className="w-20 h-8"
                    />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Tax Amount:</span>
                    <span className="font-semibold">${taxAmount.toFixed(2)}</span>
                  </div>
                </>
              )}
              
              <div className="flex justify-between text-lg font-bold border-t pt-2">
                <span>Total:</span>
                <span>${total.toFixed(2)}</span>
              </div>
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

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-orange-600 hover:bg-orange-700">
              {quote ? 'Update' : 'Create'} Quote
            </Button>
          </div>
        </form>
      </CardContent>

      {/* Quick Create Customer Dialog (Placeholder) */}
      <Dialog open={showCreateCustomerModal} onOpenChange={setShowCreateCustomerModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Customer</DialogTitle>
            <DialogDescription>
              This is a placeholder for a new customer creation form.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="customerName" className="text-right">
                Name
              </Label>
              <Input id="customerName" placeholder="Customer Name" className="col-span-3" />
            </div>
            {/* Add more customer specific form fields here */}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateCustomerModal(false)}>Cancel</Button>
            <Button type="submit">Save Customer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quick Create Product Dialog (Placeholder) */}
      <Dialog open={showCreateProductModal} onOpenChange={setShowCreateProductModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Product</DialogTitle>
            <DialogDescription>
              This is a placeholder for a new product creation form.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="productName" className="text-right">
                Name
              </Label>
              <Input id="productName" placeholder="Product Name" className="col-span-3" />
            </div>
            {/* Add more product specific form fields here */}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateProductModal(false)}>Cancel</Button>
            <Button type="submit">Save Product</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quick Create Project Dialog (Placeholder) */}
      <Dialog open={showCreateProjectModal} onOpenChange={setShowCreateProjectModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
            <DialogDescription>
              This is a placeholder for a new project creation form.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="projectName" className="text-right">
                Name
              </Label>
              <Input id="projectName" placeholder="Project Name" className="col-span-3" />
            </div>
            {/* Add more project specific form fields here */}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateProjectModal(false)}>Cancel</Button>
            <Button type="submit">Save Project</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
