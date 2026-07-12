import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/apiClient";

const CATEGORIES = [
  { value: "locks", label: "Locks" },
  { value: "keys", label: "Keys" },
  { value: "installation", label: "Installation Services" },
  { value: "repair", label: "Repair Services" },
  { value: "emergency", label: "Emergency Services" },
  { value: "security_systems", label: "Security Systems" },
  { value: "other", label: "Other" },
];

export default function ProductSelector({
  products = [],
  value,
  onValueChange,
  onProductCreated,
}) {
  const [showAddNew, setShowAddNew] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "locks",
    sku: "",
  });

  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (data) => api.post("/products", data),
    onSuccess: (newProduct) => {
  // 🔴 DO NOT invalidate global queries
  // queryClient.invalidateQueries({ queryKey: ["products"] });

  // ✅ Instead: update cache manually
  queryClient.setQueryData(["products"], (old = []) => {
    return [...old, newProduct];
  });

  onValueChange(newProduct.id);
  onProductCreated?.(newProduct);
  setShowAddNew(false);

  setFormData({
    name: "",
    description: "",
    price: "",
    category: "locks",
    sku: "",
  });
},

  });

 const handleSubmit = (e) => {
  e?.preventDefault?.();

  const name = formData.name.trim().toLowerCase();

  const exists = products.some(
    (p) => p.name.trim().toLowerCase() === name
  );

  if (exists) {
    alert("A product with this name already exists.");
    return;
  }

  createMutation.mutate({
    ...formData,
    price: parseFloat(formData.price),
  });
};


  return (
    <>
      {/* PRODUCT SELECT + PLUS BUTTON */}
      <div className="flex items-center gap-2">
        <Select
          value={value}
          onValueChange={(val) => {
            if (val === "_CUSTOM_ITEM") {
              onValueChange("_CUSTOM_ITEM");
            } else {
              onValueChange(val);
            }
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select product" />
          </SelectTrigger>

          <SelectContent className="z-[100000]">
            <SelectItem
              value="_CUSTOM_ITEM"
              className="bg-purple-50 border-b border-purple-200 text-purple-700 font-medium"
            >
              ✏️ Other (Custom Item)
            </SelectItem>

            {products.map((product) => (
              <SelectItem key={product.id} value={product.id}>
                {product.name} - ${product.price}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

            <Button
              type="button"
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              onClick={() => setShowAddNew(true)}
            >
              Add Product
            </Button>

      </div>

      {/* ADD NEW PRODUCT MODAL */}
      <Dialog open={showAddNew} onOpenChange={setShowAddNew}>
        <DialogContent className="z-[100000]">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-bold">
                Add New Product
              </DialogTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowAddNew(false)}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </DialogHeader>

          <Card>
            <CardContent className="pt-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  e.stopPropagation(); // ✅ IMPORTANT: stops InvoiceForm submit
                  handleSubmit(e);
                }}
                className="space-y-4"
              >

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Name *</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>SKU</Label>
                    <Input
                      value={formData.sku}
                      onChange={(e) =>
                        setFormData({ ...formData, sku: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Price *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData({ ...formData, price: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(val) =>
                        setFormData({ ...formData, category: val })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((c) => (
                          <SelectItem key={c.value} value={c.value}>
                            {c.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    rows={3}
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        description: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowAddNew(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation(); // ✅ prevents InvoiceForm submit
                      handleSubmit(e);
                    }}
                    className="flex-1 bg-blue-600 hover:bg-blue-700"
                  >
                    Add Product
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </DialogContent>
      </Dialog>
    </>
  );
}
