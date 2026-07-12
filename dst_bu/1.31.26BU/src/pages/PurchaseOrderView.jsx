import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/apiClient";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/**
 * PurchaseOrderView
 * Receiving + mark received (DB-connected)
 */
export default function PurchaseOrderView({ order, onBack }) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("ordered");

  const queryClient = useQueryClient();

  /* ---------------------------
     Load items from order
  ---------------------------- */
  useEffect(() => {
    if (order?.items) {
      setItems(
        order.items.map((i) => ({
          ...i,
          qty_received: i.qty_received ?? 0,
        }))
      );
    }
  }, [order]);

  /* ---------------------------
     Auto-calc status
  ---------------------------- */
 
  function updateItem(index, value) {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      qty_received: Math.max(0, Math.min(value, updated[index].qty)),
    };
    setItems(updated);
  }

  function updateStatus() {
    if (!items.length) {
      setStatus("ordered");
      return;
    }

    const allReceived = items.every(
      (i) => i.qty_received >= i.qty
    );

    const anyReceived = items.some(
      (i) => i.qty_received > 0
    );

    if (allReceived) setStatus("received");
    else if (anyReceived) setStatus("partial");
    else setStatus("ordered");
  }

  function markAllReceived() {
    setItems((prev) =>
      prev.map((i) => ({
        ...i,
        qty_received: i.qty,
      }))
    );
  }

  /* ---------------------------
     SAVE TO DATABASE
  ---------------------------- */
  const saveReceivingMutation = useMutation({
    mutationFn: async () => {
      return api.patch(`/purchase-orders/${order.id}`, {
        status,
        received: status === "received",
        received_date:
          status === "received" ? new Date().toISOString() : null,
        items: items.map((i) => ({
          id: i.id,
          qty_received: i.qty_received,
        })),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      queryClient.invalidateQueries({ queryKey: ["pending-purchase-orders"] });
    },
  });

  function handleSave() {
    saveReceivingMutation.mutate();
  }

  if (!order) return null;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <Button variant="ghost" onClick={onBack}>
            ← Back
          </Button>

          <h1 className="text-xl font-semibold mt-2">
            Purchase Order
          </h1>

          <div className="text-sm text-muted-foreground">
            {order.vendor_name} • {order.order_number || "—"}
          </div>
        </div>

        <select
         value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="border rounded px-3 py-1 text-sm"
        >
        <option value="ordered">Ordered</option>
        <option value="partial">Partial</option>
        <option value="received">Received</option>
        </select>

      </div>

      {/* Items */}
      <div className="border rounded-lg bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>Ordered</TableHead>
              <TableHead>Received</TableHead>
              <TableHead>Remaining</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {items.map((item, idx) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">
                  {item.name}
                </TableCell>

                <TableCell>{item.qty}</TableCell>

                <TableCell>
                  <Input
                    type="number"
                    min="0"
                    max={item.qty}
                    value={item.qty_received}
                    onChange={(e) =>
                      updateItem(idx, Number(e.target.value))
                    }
                  />
                </TableCell>

                <TableCell>
                  {Math.max(0, item.qty - item.qty_received)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Actions */}
      <div className="flex justify-between items-center mt-4">
        <Button
          variant="outline"
          onClick={markAllReceived}
        >
          Mark All Received
        </Button>

        <Button
          onClick={handleSave}
          disabled={saveReceivingMutation.isLoading}
        >
          {saveReceivingMutation.isLoading
            ? "Saving…"
            : status === "received"
            ? "Mark as Received"
            : "Save Receiving"}
        </Button>
      </div>
    </div>
  );
}

/* ---------------------------------
   Status Badge
--------------------------------- */
function StatusBadge({ status }) {
  const map = {
    ordered: "bg-yellow-100 text-yellow-800",
    partial: "bg-blue-100 text-blue-800",
    received: "bg-green-100 text-green-800",
  };

  return (
    <span
      className={`px-3 py-1 rounded text-sm font-medium ${
        map[status] || ""
      }`}
    >
      {status}
    </span>
  );
}