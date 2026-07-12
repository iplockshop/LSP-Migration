import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/apiClient";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Package, ChevronRight } from "lucide-react";

export default function PendingPurchaseOrders() {
  const navigate = useNavigate();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["pending-purchase-orders"],
    queryFn: async () => {
      const res = await api.get("/purchase-orders?status=pending");
      return res || [];
    },
  });

  const pending = orders.filter(o => !o.received);

  return (
    <Card className="border border-amber-200 shadow-sm bg-amber-50">
      <CardHeader className="py-3 px-4 border-b border-amber-200">
        <CardTitle className="text-sm font-semibold flex items-center gap-2 text-amber-900">
          <Package className="w-4 h-4" />
          Pending Purchase Orders
          <Badge variant="outline" className="ml-auto">
            {pending.length}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="p-3 space-y-2">
        {isLoading && (
          <p className="text-xs text-gray-600">Loading orders…</p>
        )}

        {!isLoading && pending.length === 0 && (
          <p className="text-xs text-gray-600">All orders received 🎉</p>
        )}

        {pending.slice(0, 4).map(order => (
          <div
            key={order.id}
            className="flex items-center justify-between bg-white border border-amber-200 rounded-md px-3 py-2"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">
                {order.vendor_name}
              </p>
              <p className="text-[11px] text-gray-600 truncate">
                PO #{order.order_number}
              </p>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                navigate(`${createPageUrl("PurchaseOrders")}/${order.id}`)
              }
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        ))}

        {pending.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="w-full mt-2"
            onClick={() => navigate(createPageUrl("PurchaseOrders"))}
          >
            View All Orders
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
