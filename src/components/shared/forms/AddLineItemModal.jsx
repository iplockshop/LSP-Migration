import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { X } from "lucide-react";
import ProductSelector from "../../products/ProductSelector";
import ServiceSelector from "../../products/ServiceSelector";
import { CurrencyInput } from "../ui/CurrencyInput";

export default function AddLineItemModal({
  open,
  onOpenChange,
  products = [],
  services = [],
  onAddItem
}) {
  const [activeTab, setActiveTab] = useState("product");
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [selectedServiceId, setSelectedServiceId] = useState(null);

  const [formData, setFormData] = useState({
    product_name: "",
    description: "",
    quantity: 1,
    unit: "each",
    unit_price: 0,
    taxable: true,
    is_custom: true
  });

  // RESET
  useEffect(() => {
    if (!open) {
      setActiveTab("product");
      setSelectedProductId(null);
      setSelectedServiceId(null);
      setFormData({
        product_name: "",
        description: "",
        quantity: 1,
        unit: "each",
        unit_price: 0,
        taxable: true,
        is_custom: true
      });
    }
  }, [open]);

  // PRODUCT AUTOFILL
  useEffect(() => {
    if (selectedProductId && selectedProductId !== "_CUSTOM_ITEM") {
      const product = products.find(p => p.id === selectedProductId);
      if (product) {
        setFormData({
          product_id: product.id,
          product_name: product.name,
          description: product.description || "",
          quantity: 1,
          unit: "each",
          unit_price: Number(product.price) || 0,
          taxable: true,
          is_custom: false
        });
      }
    }
  }, [selectedProductId, products]);

  // SERVICE AUTOFILL
  useEffect(() => {
    if (selectedServiceId && selectedServiceId !== "_CUSTOM_ITEM") {
      const service = services.find(s => s.id === selectedServiceId);
      if (service) {
        setFormData({
          product_id: `SERVICE-${service.id}`,
          product_name: service.name,
          description: service.description || "",
          quantity: 1,
          unit: "hour",
          unit_price: Number(service.default_rate) || 0,
          taxable: true,
          is_custom: false
        });
      }
    }
  }, [selectedServiceId, services]);

  const handleSave = () => {
    if (!formData.product_name.trim()) return;

    const quantity = Number(formData.quantity) || 0;
    const unitPrice = Number(formData.unit_price) || 0;

    onAddItem({
      ...formData,
      quantity,
      unit_price: unitPrice,
      total: Number((quantity * unitPrice).toFixed(2))
    });

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex justify-between items-center">
            <DialogTitle>Add Line Item</DialogTitle>
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
              <X />
            </Button>
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-3 mb-4">
            <TabsTrigger value="product">Product</TabsTrigger>
            <TabsTrigger value="service">Service</TabsTrigger>
            <TabsTrigger value="custom">Custom Item</TabsTrigger>
          </TabsList>

          {/* PRODUCT */}
          <TabsContent value="product" className="space-y-4">
            <Label>Select Product</Label>
            <ProductSelector
              products={products}
              value={selectedProductId}
              onValueChange={setSelectedProductId}
              onProductCreated={(newProduct) => {
                setSelectedProductId(newProduct.id);
              }}
            />

            {selectedProductId && (
              <>
                <Label>Name</Label>
                <Input value={formData.product_name} onChange={e => setFormData({ ...formData, product_name: e.target.value })} />

                <Label>Description</Label>
                <Textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />

                <Label>Quantity</Label>
                <Input type="number" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: Number(e.target.value) })} />

                <Label>Price</Label>
                <CurrencyInput value={formData.unit_price} onChange={val => setFormData({ ...formData, unit_price: Number(val) })} />
              </>
            )}
          </TabsContent>

          {/* SERVICE */}
          <TabsContent value="service" className="space-y-4">
            <Label>Select Service</Label>
            <ServiceSelector
              services={services}
              value={selectedServiceId}
              onValueChange={setSelectedServiceId}
            />

            {selectedServiceId && (
              <>
                <Label>Name</Label>
                <Input value={formData.product_name} onChange={e => setFormData({ ...formData, product_name: e.target.value })} />

                <Label>Description</Label>
                <Textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />

                <Label>Hours</Label>
                <Input type="number" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: Number(e.target.value) })} />

                <Label>Rate</Label>
                <CurrencyInput value={formData.unit_price} onChange={val => setFormData({ ...formData, unit_price: Number(val) })} />
              </>
            )}
          </TabsContent>

          {/* CUSTOM */}
          <TabsContent value="custom" className="space-y-4">
            <Label>Name</Label>
            <Input value={formData.product_name} onChange={e => setFormData({ ...formData, product_name: e.target.value })} />

            <Label>Description</Label>
            <Textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />

            <Label>Quantity</Label>
            <Input type="number" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: Number(e.target.value) })} />

            <Label>Unit</Label>
            <Input value={formData.unit} onChange={e => setFormData({ ...formData, unit: e.target.value })} />

            <Label>Price</Label>
            <CurrencyInput value={formData.unit_price} onChange={val => setFormData({ ...formData, unit_price: Number(val) })} />
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave}>Add Line Item</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
