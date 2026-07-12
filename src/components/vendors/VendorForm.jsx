import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export default function VendorForm({ open, onOpenChange, onSaved }) {
  const [form, setForm] = useState({
    name: "",
    sales_rep_name: "",
    sales_rep_phone: "",
    sales_rep_email: "",
    vendor_phone: "",
    vendor_email: "",
    website: "",
    account_number: "",
    notes: "",
  })

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  function update(key, value) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  async function saveVendor() {
    setError("")

    if (!form.name.trim()) {
      setError("Vendor name is required")
      return
    }

    try {
      setSaving(true)

      const res = await fetch("https://locksmith-pro.info/api/vendors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })

      const data = await res.json()

      if (!res.ok) {
        console.error("Save failed:", data)
        setError(data.error || "Failed to save vendor")
        return
      }

      onSaved?.(data)
      onOpenChange(false)

      // Reset form after save
      setForm({
        name: "",
        sales_rep_name: "",
        sales_rep_phone: "",
        sales_rep_email: "",
        vendor_phone: "",
        vendor_email: "",
        website: "",
        account_number: "",
        notes: "",
      })

    } catch (err) {
      console.error(err)
      setError("Network error saving vendor")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Add Vendor</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">

          {error && (
            <div className="border border-red-500/30 bg-red-500/10 p-3 text-sm rounded-md">
              {error}
            </div>
          )}

          <div>
            <Label>Vendor Name *</Label>
            <Input
              value={form.name}
              onChange={e => update("name", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            <div>
              <Label>Sales Rep Name</Label>
              <Input
                value={form.sales_rep_name}
                onChange={e => update("sales_rep_name", e.target.value)}
              />
            </div>

            <div>
              <Label>Sales Rep Phone</Label>
              <Input
                value={form.sales_rep_phone}
                onChange={e => update("sales_rep_phone", e.target.value)}
              />
            </div>

            <div className="md:col-span-2">
              <Label>Sales Rep Email</Label>
              <Input
                value={form.sales_rep_email}
                onChange={e => update("sales_rep_email", e.target.value)}
              />
            </div>

            <div>
              <Label>Vendor Phone</Label>
              <Input
                value={form.vendor_phone}
                onChange={e => update("vendor_phone", e.target.value)}
              />
            </div>

            <div>
              <Label>Vendor Email</Label>
              <Input
                value={form.vendor_email}
                onChange={e => update("vendor_email", e.target.value)}
              />
            </div>

            <div className="md:col-span-2">
              <Label>Website</Label>
              <Input
                value={form.website}
                onChange={e => update("website", e.target.value)}
                placeholder="https://vendor.com"
              />
            </div>

            <div className="md:col-span-2">
              <Label>Account Number</Label>
              <Input
                value={form.account_number}
                onChange={e => update("account_number", e.target.value)}
              />
            </div>

            <div className="md:col-span-2">
              <Label>Notes</Label>
              <Textarea
                rows={3}
                value={form.notes}
                onChange={e => update("notes", e.target.value)}
              />
            </div>

          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>

            <Button
              type="button"
              disabled={saving}
              onClick={saveVendor}
            >
              {saving ? "Saving..." : "Save Vendor"}
            </Button>
          </div>

        </div>
      </DialogContent>
    </Dialog>
  )
}
