"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";
import { Package, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface OrderItem { id: number; productId: number; productNameSnapshot: string; unitPriceSnapshot: number; quantity: number; lineTotal: number; }
interface OrderResponse { id: number; userId: number; status: string; totalAmount: number; createdAt: string; items: OrderItem[]; }

async function fetchOrders(): Promise<OrderResponse[]> {
  const { data } = await apiClient.get("/api/v1/orders"); return data;
}

export default function OrdersPage() {
  const { isAuthenticated } = useAuthStore();
  const { data: orders, isLoading } = useQuery({ queryKey: ["orders"], queryFn: fetchOrders, enabled: isAuthenticated });

  if (!isAuthenticated) {
    return <div className="px-4 py-20 text-center"><p className="mb-4 text-zinc-500">Sign in to view orders</p><Link href="/login" className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white">Sign In</Link></div>;
  }
  if (isLoading) return <div className="mx-auto max-w-2xl animate-pulse px-4 py-12 space-y-4"><div className="h-8 w-32 rounded bg-zinc-100"/><div className="h-24 rounded-xl bg-zinc-100"/></div>;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/" className="mb-6 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="h-4 w-4"/> Back</Link>
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-zinc-900">My Orders</h1>

      {orders && orders.length === 0 ? (
        <div className="py-20 text-center"><Package className="mx-auto mb-4 h-12 w-12 text-zinc-300"/><p className="text-lg font-semibold text-zinc-900">No orders yet</p><Link href="/" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900">Start shopping</Link></div>
      ) : (
        <div className="space-y-4">
          {orders?.map((o) => (
            <Link key={o.id} href={`/orders/${o.id}`} className="block rounded-xl border border-zinc-200 bg-white p-5 transition-shadow hover:shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-zinc-900">Order #{o.id}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${o.status === "CONFIRMED" ? "bg-green-50 text-green-700" : o.status === "FAILED" ? "bg-red-50 text-red-700" : "bg-zinc-100 text-zinc-600"}`}>{o.status}</span>
              </div>
              <div className="space-y-1">
                {o.items.map((i) => (
                  <div key={i.id} className="flex justify-between text-sm text-zinc-600">
                    <span>{i.productNameSnapshot} x {i.quantity}</span>
                    <span>${i.lineTotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3">
                <span className="text-xs text-zinc-400">{new Date(o.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</span>
                <span className="text-base font-bold text-zinc-900">${o.totalAmount.toFixed(2)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
