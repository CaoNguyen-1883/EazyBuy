"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { ShoppingCart, Eye } from "lucide-react";

interface OrderItem { id: number; productNameSnapshot: string; unitPriceSnapshot: number; quantity: number; lineTotal: number; }
interface OrderResponse { id: number; userId: number; status: string; totalAmount: number; createdAt: string; items: OrderItem[]; }

async function fetchAllOrders(): Promise<OrderResponse[]> {
  const { data } = await apiClient.get("/api/v1/orders/all"); return data;
}

export default function AdminOrdersPage() {
  const { data: orders, isLoading } = useQuery({ queryKey: ["admin-orders"], queryFn: fetchAllOrders });

  const items = orders ?? [];

  return (
    <div>
      <div className="mb-6"><h1 className="text-2xl font-bold tracking-tight text-zinc-900">Orders</h1><p className="mt-1 text-sm text-zinc-500">{items.length} total</p></div>

      {isLoading ? <div className="animate-pulse space-y-3"><div className="h-20 rounded-xl bg-zinc-100"/><div className="h-20 rounded-xl bg-zinc-100"/></div> : (
        items.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-20 text-zinc-400"><ShoppingCart className="h-5 w-5"/> No orders yet</div>
        ) : (
          <div className="space-y-3">
            {items.map((o) => (
              <div key={o.id} className="rounded-xl border border-zinc-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div>
                    <span className="text-sm font-semibold text-zinc-900">Order #{o.id}</span>
                    <span className="ml-3 text-xs text-zinc-400">User #{o.userId}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-zinc-400">{new Date(o.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${o.status === "CONFIRMED" ? "bg-green-50 text-green-700" : o.status === "FAILED" ? "bg-red-50 text-red-700" : "bg-zinc-100 text-zinc-600"}`}>{o.status}</span>
                    <span className="text-base font-bold text-zinc-900">${o.totalAmount.toFixed(2)}</span>
                  </div>
                </div>
                {o.items.length > 0 && (
                  <div className="border-t border-zinc-100 pt-3 flex flex-wrap gap-2">
                    {o.items.map((i) => (
                      <span key={i.id} className="rounded-lg bg-zinc-50 px-3 py-1 text-xs text-zinc-600">{i.productNameSnapshot} x{i.quantity}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
