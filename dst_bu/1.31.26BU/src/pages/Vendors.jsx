import { useState } from "react"
import { Button } from "@/components/ui/button"
import VendorForm from "@/components/vendors/VendorForm"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Plus, Pencil } from "lucide-react"

export default function Vendors() {
  // -----------------------------
  // LOCAL STATE (Phase 1 only)
  // -----------------------------
  const [vendors, setVendors] = useState([])
  const [formOpen, setFormOpen] = useState(false)
  const [editingVendor, setEditingVendor] = useState(null)

  // -----------------------------
  // SAVE HANDLER (ADD / EDIT)
  // -----------------------------
  function handleSaveVendor(data) {
    if (editingVendor) {
      // EDIT EXISTING
      setVendors((prev) =>
        prev.map((v) =>
          v.id === editingVendor.id ? { ...v, ...data } : v
        )
      )
    } else {
      // ADD NEW
      setVendors((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          ...data,
        },
      ])
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-semibold">Vendors</h1>

        <Button
          onClick={() => {
            setEditingVendor(null)
            setFormOpen(true)
          }}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Vendor
        </Button>
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vendor</TableHead>
              <TableHead>Sales Rep</TableHead>
              <TableHead>Rep Phone</TableHead>
              <TableHead>Rep Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {vendors.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-6 text-muted-foreground"
                >
                  No vendors found
                </TableCell>
              </TableRow>
            )}

            {vendors.map((vendor) => (
              <TableRow key={vendor.id}>
                <TableCell className="font-medium">
                  {vendor.name}
                </TableCell>

                <TableCell>
                  {vendor.sales_rep_name || "—"}
                </TableCell>

                <TableCell>
                  {vendor.sales_rep_phone || "—"}
                </TableCell>

                <TableCell>
                  {vendor.sales_rep_email || "—"}
                </TableCell>

                <TableCell>
                  {vendor.is_active ? (
                    <span className="text-green-600 font-medium">
                      Active
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      Inactive
                    </span>
                  )}
                </TableCell>

                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setEditingVendor(vendor)
                      setFormOpen(true)
                    }}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Vendor Form Modal */}
      <VendorForm
        open={formOpen}
        onOpenChange={setFormOpen}
        initialData={editingVendor}
        onSave={handleSaveVendor}
      />
    </div>
  )
}
