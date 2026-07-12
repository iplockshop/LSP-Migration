import React, { useState } from "react";
import { api } from "@/api/apiClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Edit, Trash2, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CurrencyInput } from "@/components/shared/ui/CurrencyInput";

export default function ProductsServicesManager() {
  const queryClient = useQueryClient();
  
  // Product state
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productFormData, setProductFormData] = useState({
    name: '',
    description: '',
    price: 0,
    category: 'other',
    sku: ''
  });

  // Service state
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [serviceFormData, setServiceFormData] = useState({
    name: '',
    description: '',
    default_rate: 0
  });

// Fetch products
const { data: products = [] } = useQuery({
  queryKey: ['products'],
  queryFn: () => api.get("/products"),
});

// Fetch services
const { data: services = [] } = useQuery({
  queryKey: ['services'],
  queryFn: () => api.get("/services"),
});

// Product mutations
const createProductMutation = useMutation({
  mutationFn: (data) => api.post("/products", data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    setShowProductForm(false);
    resetProductForm();
  },
});

const updateProductMutation = useMutation({
  mutationFn: ({ id, data }) => api.put(`/products/${id}`, data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    setShowProductForm(false);
    setEditingProduct(null);
    resetProductForm();
  },
});

const deleteProductMutation = useMutation({
  mutationFn: (id) => api.delete(`/products/${id}`),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
  },
});

// Service mutations
const createServiceMutation = useMutation({
  mutationFn: (data) => api.post("/services", data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['services'] });
    setShowServiceForm(false);
    resetServiceForm();
  },
});

const updateServiceMutation = useMutation({
  mutationFn: ({ id, data }) => api.put(`/services/${id}`, data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['services'] });
    setShowServiceForm(false);
    setEditingService(null);
    resetServiceForm();
  },
});

const deleteServiceMutation = useMutation({
  mutationFn: (id) => api.delete(`/services/${id}`),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['services'] });
  },
});


  const resetProductForm = () => {
    setProductFormData({
      name: '',
      description: '',
      price: 0,
      category: 'other',
      sku: ''
    });
    setEditingProduct(null);
  };

  const resetServiceForm = () => {
    setServiceFormData({
      name: '',
      description: '',
      default_rate: 0
    });
    setEditingService(null);
  };

  const handleProductSubmit = (e) => {
    e.preventDefault();
    if (editingProduct) {
      updateProductMutation.mutate({ id: editingProduct.id, data: productFormData });
    } else {
      createProductMutation.mutate(productFormData);
    }
  };

  const handleServiceSubmit = (e) => {
    e.preventDefault();
    if (editingService) {
      updateServiceMutation.mutate({ id: editingService.id, data: serviceFormData });
    } else {
      createServiceMutation.mutate(serviceFormData);
    }
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setProductFormData({
      name: product.name || '',
      description: product.description || '',
      price: product.price || 0,
      category: product.category || 'other',
      sku: product.sku || ''
    });
    setShowProductForm(true);
  };

  const handleEditService = (service) => {
    setEditingService(service);
    setServiceFormData({
      name: service.name || '',
      description: service.description || '',
      default_rate: service.default_rate || 0
    });
    setShowServiceForm(true);
  };

  const handleDeleteProduct = (id) => {
    if (window.confirm("Are you sure you want to delete this product? This action cannot be undone.")) {
      deleteProductMutation.mutate(id);
    }
  };

  const handleDeleteService = (id) => {
    if (window.confirm("Are you sure you want to delete this service? This action cannot be undone.")) {
      deleteServiceMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Products Section */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-2xl">Manage Products</CardTitle>
            <Button
              onClick={() => {
                resetProductForm();
                setShowProductForm(true);
              }}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Product
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {products.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No products yet. Add your first product to get started.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {product.description || '-'}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          {product.category}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">{product.sku || '-'}</TableCell>
                      <TableCell className="text-right font-semibold">
                        ${product.price?.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditProduct(product)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteProduct(product.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Services Section */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-2xl">Manage Services</CardTitle>
            <Button
              onClick={() => {
                resetServiceForm();
                setShowServiceForm(true);
              }}
              className="bg-green-600 hover:bg-green-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Service
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {services.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No services yet. Add your first service to get started.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Default Rate</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {services.map((service) => (
                    <TableRow key={service.id}>
                      <TableCell className="font-medium">{service.name}</TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {service.description || '-'}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        ${service.default_rate?.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditService(service)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteService(service.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Product Form Dialog */}
      <Dialog open={showProductForm} onOpenChange={setShowProductForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleProductSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Product Name *</Label>
              <Input
                value={productFormData.name}
                onChange={(e) => setProductFormData({ ...productFormData, name: e.target.value })}
                placeholder="Enter product name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={productFormData.description}
                onChange={(e) => setProductFormData({ ...productFormData, description: e.target.value })}
                placeholder="Enter product description"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select
                  value={productFormData.category}
                  onValueChange={(value) => setProductFormData({ ...productFormData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="locks">Locks</SelectItem>
                    <SelectItem value="keys">Keys</SelectItem>
                    <SelectItem value="installation">Installation</SelectItem>
                    <SelectItem value="repair">Repair</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                    <SelectItem value="security_systems">Security Systems</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>SKU</Label>
                <Input
                  value={productFormData.sku}
                  onChange={(e) => setProductFormData({ ...productFormData, sku: e.target.value })}
                  placeholder="SKU code (optional)"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Price *</Label>
              <CurrencyInput
                value={productFormData.price}
                onChange={(value) => {
                  let raw = typeof value === 'number' 
                    ? value 
                    : value?.target?.value ?? value ?? '0';
                  const numValue = parseFloat(raw) || 0;
                  setProductFormData({ ...productFormData, price: numValue });
                }}
                required
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowProductForm(false);
                  resetProductForm();
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-blue-600 hover:bg-blue-700"
                disabled={createProductMutation.isPending || updateProductMutation.isPending}
              >
                {editingProduct ? 'Update Product' : 'Add Product'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Service Form Dialog */}
      <Dialog open={showServiceForm} onOpenChange={setShowServiceForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingService ? 'Edit Service' : 'Add New Service'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleServiceSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Service Name *</Label>
              <Input
                value={serviceFormData.name}
                onChange={(e) => setServiceFormData({ ...serviceFormData, name: e.target.value })}
                placeholder="Enter service name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={serviceFormData.description}
                onChange={(e) => setServiceFormData({ ...serviceFormData, description: e.target.value })}
                placeholder="Enter service description"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Default Rate *</Label>
              <CurrencyInput
                value={serviceFormData.default_rate}
                onChange={(value) => {
                  let raw = typeof value === 'number' 
                    ? value 
                    : value?.target?.value ?? value ?? '0';
                  const numValue = parseFloat(raw) || 0;
                  setServiceFormData({ ...serviceFormData, default_rate: numValue });
                }}
                required
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowServiceForm(false);
                  resetServiceForm();
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-green-600 hover:bg-green-700"
                disabled={createServiceMutation.isPending || updateServiceMutation.isPending}
              >
                {editingService ? 'Update Service' : 'Add Service'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}