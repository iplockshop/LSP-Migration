import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import VendorForm from "@/components/vendors/VendorForm"
import { api } from "@/api/apiClient"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

/**
 * PurchaseOrderForm
 * Uses real Vendors table
 */
export default function PurchaseOrderForm({
  open,
  onOpenChange,
  initialData = null,
  onSave,
}) {
  const isEdit = Boolean(initialData)

  /* -------------------- STATE -------------------- */

  const [vendors, setVendors] = useState([])
  const [showVendorModal, setShowVendorModal] = useState(false)

  const [form, setForm] = useState({
    vendor_id: "",
    order_number: "",
    order_date: "",
    status: "ordered",
    items: [],
    notes: "",
  })

  /* -------------------- LOAD VENDORS -------------------- */

  useEffect(() => {
    loadVendors()
  }, [])

  async function loadVendors() {
    try {
      const data = await api.get("/vendors")
      setVendors(data || [])
    } catch (err) {
      console.error("Failed to load vendors", err)
    }
  }

  /* -------------------- LOAD EDIT DATA -------------------- */

  useEffect(() => {
  if (!initialData) return

  setForm({
    vendor_id: initialData.vendor_id ?? "",
    order_number: initialData.order_number ?? "",
    order_date: initialData.order_date ?? "",
    status: initialData.status ?? "ordered",
    notes: initialData.notes ?? "",

    items: (initialData.items || []).map(item => ({
      id: item.id,
      name: item.item_name,
      qty: item.qty_ordered,
      unit_price: item.unit_price,
    })),
  })
}, [initialData])

  /* -------------------- HELPERS -------------------- */

  function updateField(key, value) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  function addItem() {
    setForm(prev => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: crypto.randomUUID(),
          name: "",
          qty: 1,
          unit_price: 0,
        },
      ],
    }))
  }

  function updateItem(index, key, value) {
    const items = [...form.items]
    items[index] = { ...items[index], [key]: value }
    setForm(prev => ({ ...prev, items }))
  }

  function removeItem(index) {
    const items = [...form.items]
    items.splice(index, 1)
    setForm(prev => ({ ...prev, items }))
  }

  function calculateTotal() {
    return form.items.reduce(
      (sum, item) => sum + item.qty * item.unit_price,
      0
    )
  }

  async function handleSubmit(e) {
  e.preventDefault()
  if (!form.vendor_id) return

  const payload = {
    ...form,
    subtotal: calculateTotal(),
    total: calculateTotal(),
  }

  try {
    const saved = isEdit
  ? await api.put(`/purchase-orders/${initialData.id}`, payload)
  : await api.post("/purchase-orders", payload)

    onSave?.(saved)       // update UI with what DB returned
    onOpenChange(false)   // close modal
  } catch (err) {
    console.error("Save PO failed:", err)
    alert(err.message || "Save failed")
  }
}

  /* -------------------- RENDER -------------------- */

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Purchase Order" : "New Purchase Order"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-2">

          {/* HEADER */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
            <label className="text-sm font-medium">Status</label>
            <select
                className="w-full border rounded-md h-10 px-3 text-sm"
                value={form.status}
                onChange={(e) => updateField("status", e.target.value)}
            >
                <option value="ordered">Ordered</option>
                <option value="partial">Partial</option>
                <option value="received">Received</option>
                <option value="cancelled">Cancelled</option>
            </select>
            </div>

            {/* Vendor */}
            <div>
              <label className="text-sm font-medium">Vendor *</label>
              <select
                className="w-full border rounded-md h-10 px-3 text-sm"
                value={form.vendor_id}
                onChange={(e) => {
                  if (e.target.value === "__add__") {
                    setShowVendorModal(true)
                  } else {
                    updateField("vendor_id", e.target.value)
                  }
                }}
                required
              >
                <option value="">Select vendor…</option>
                <option value="__add__">➕ Add New Vendor</option>

                {vendors.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium">Order #</label>
              <Input
                value={form.order_number}
                onChange={(e) =>
                  updateField("order_number", e.target.value)
                }
              />
            </div>

            <div>
              <label className="text-sm font-medium">Order Date</label>
              <Input
                type="date"
                value={form.order_date}
                onChange={(e) =>
                  updateField("order_date", e.target.value)
                }
              />
            </div>
          </div>

          {/* ITEMS */}
          <div className="border rounded-md">
            <div className="flex justify-between items-center px-3 py-2 border-b">
              <span className="font-medium">Items</span>
              <Button type="button" size="sm" variant="outline" onClick={addItem}>
                + Add Item
              </Button>
            </div>

            {form.items.length === 0 && (
              <div className="p-4 text-sm text-muted-foreground">
                No items added
              </div>
            )}

            {form.items.map((item, idx) => (
              <div key={item.id} className="grid grid-cols-12 gap-2 p-3">
                <div className="col-span-5">
                  <Input
                    placeholder="Item description"
                    value={item.name}
                    onChange={(e) =>
                      updateItem(idx, "name", e.target.value)
                    }
                  />
                </div>

                <div className="col-span-2">
                  <Input
                    type="number"
                    min="1"
                    value={item.qty}
                    onChange={(e) =>
                      updateItem(idx, "qty", Number(e.target.value))
                    }
                  />
                </div>

                <div className="col-span-3">
                  <Input
                    type="number"
                    step="0.01"
                    value={item.unit_price}
                    onChange={(e) =>
                      updateItem(idx, "unit_price", Number(e.target.value))
                    }
                  />
                </div>

                <div className="col-span-1 text-sm">
                  ${(item.qty * item.unit_price).toFixed(2)}
                </div>

                <div className="col-span-1 text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItem(idx)}
                  >
                    ✕
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* NOTES */}
          <div>
            <label className="text-sm font-medium">Notes</label>
            <Textarea
              rows={3}
              value={form.notes}
              onChange={(e) => updateField("notes", e.target.value)}
            />
          </div>
</div>
          {/* FOOTER */}
 
        <div className="sticky bottom-0 bg-background border-t pt-3 mt-3 flex justify-between items-center">
          <span className="font-medium">
            Total: ${calculateTotal().toFixed(2)}
          </span>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              {isEdit ? "Save Changes" : "Create Order"}
            </Button>
          </div>
        </div>
        </form>

        {/* ADD VENDOR MODAL */}
        <VendorForm
  open={showVendorModal}
  onOpenChange={setShowVendorModal}
  onSaved={(newVendor) => {
    setShowVendorModal(false)

    setVendors(prev => [...prev, newVendor])   // add to list
    updateField("vendor_id", newVendor.id)     // auto-select
  }}
/>

      </DialogContent>
    </Dialog>
  )
}
