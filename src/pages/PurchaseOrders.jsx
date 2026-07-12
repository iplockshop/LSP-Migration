import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import PurchaseOrderForm from "@/components/purchase-orders/PurchaseOrderForm"
import { api } from "@/api/apiClient"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { Plus, Pencil } from "lucide-react"

export default function PurchaseOrders() {
  const [orders, setOrders] = useState([])
  const [formOpen, setFormOpen] = useState(false)
  const [editingOrder, setEditingOrder] = useState(null)

  // -------------------------
  // LOAD ORDERS FROM DB
  // -------------------------
  useEffect(() => {
    loadOrders()
  }, [])

  async function loadOrders() {
    try {
      const data = await api.get("/purchase-orders")
      setOrders(data || [])
    } catch (err) {
      console.error("Failed to load purchase orders", err)
    }
  }

  // -------------------------
  // SAVE HANDLER (DB RESULT)
  // -------------------------
  function handleSaveOrder(savedOrder) {
    if (editingOrder) {
      setOrders((prev) =>
        prev.map((o) => (o.id === savedOrder.id ? savedOrder : o))
      )
    } else {
      setOrders((prev) => [savedOrder, ...prev])
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-semibold">Purchase Orders</h1>

        <Button
          onClick={() => {
            setEditingOrder(null)
            setFormOpen(true)
          }}
        >
          <Plus className="w-4 h-4 mr-2" />
          New Purchase Order
        </Button>
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vendor</TableHead>
              <TableHead>Order #</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Total</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {orders.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-6 text-muted-foreground"
                >
                  No purchase orders yet
                </TableCell>
              </TableRow>
            )}

            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-medium">
                  {order.vendor_name || "—"}
                </TableCell>

                <TableCell>{order.order_number || "—"}</TableCell>

                <TableCell>{order.order_date || "—"}</TableCell>

                <TableCell>
                    <select
                        value={order.status}
                        onChange={async (e) => {
                        const newStatus = e.target.value

                        try {
                            await api.patch(`/purchase-orders/${order.id}`, {
                            status: newStatus,
                            })

                            setOrders(prev =>
                            prev.map(o =>
                                o.id === order.id ? { ...o, status: newStatus } : o
                            )
                            )
                        } catch (err) {
                            console.error("Status update failed", err)
                            alert("Failed to update status")
                        }
                        }}
                        className="border rounded px-2 py-1 text-sm bg-white"
                    >
                        <option value="ordered">Ordered</option>
                        <option value="partial">Partial</option>
                        <option value="received">Received</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </TableCell>

                <TableCell>
                  ${Number(order.total ?? 0).toFixed(2)}
                </TableCell>

                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={async () => {
                      try {
                        const fullOrder = await api.get(`/purchase-orders/${order.id}`)
                        setEditingOrder(fullOrder)
                        setFormOpen(true)
                      } catch (err) {
                        console.error("Failed to load full order", err)
                        alert("Could not load order details")
                      }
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

      {/* Form Modal */}
      <PurchaseOrderForm
        open={formOpen}
        onOpenChange={setFormOpen}
        initialData={editingOrder}
        onSave={handleSaveOrder}
      />
    </div>
  )
}

/* -------------------------
   Status Badge
------------------------- */
function StatusBadge({ status }) {
  const map = {
    ordered: "bg-yellow-100 text-yellow-800",
    partial: "bg-blue-100 text-blue-800",
    received: "bg-green-100 text-green-800",
    cancelled: "bg-gray-100 text-gray-600",
  }

  const label = status || "ordered"

  return (
    <span
      className={`px-2 py-1 rounded text-xs font-medium ${
        map[label] || "bg-gray-100 text-gray-600"
      }`}
    >
      {label}
    </span>
  )
}
