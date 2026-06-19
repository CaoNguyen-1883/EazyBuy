"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";
import { ShoppingCart, Trash2, Loader2, ArrowLeft, CreditCard, XCircle, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface CartItemResponse {
  id: number; productId: number; productNameSnapshot: string;
  priceSnapshot: number; quantity: number; subTotal: number;
}
interface CartResponse { id: number; userId: number; items: CartItemResponse[]; totalCartPrice: number; }

async function fetchCart(): Promise<CartResponse | null> {
  try { const { data } = await apiClient.get("/api/v1/cart"); return data; } catch { return null; }
}
async function removeItem(itemId: number) { await apiClient.delete(`/api/v1/cart/items/${itemId}`); }
async function updateItemQty(itemId: number, quantity: number) {
  await apiClient.put(`/api/v1/cart/items/${itemId}?quantity=${quantity}`);
}

export default function CartPage() {
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const { data: cart, isLoading } = useQuery({
    queryKey: ["cart"], queryFn: fetchCart, enabled: isAuthenticated,
  });

  const removeMutation = useMutation({
    mutationFn: removeItem,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
  });

  const qtyMutation = useMutation({
    mutationFn: ({ id, qty }: { id: number; qty: number }) => updateItemQty(id, qty),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
  });

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const orderRes = await apiClient.post("/api/v1/orders");
      const order = orderRes.data as { id: number; totalAmount: number };
      const payRes = await apiClient.post(`/api/v1/payments/create?orderId=${order.id}&amount=${order.totalAmount}`);
      window.location.href = payRes.data.paymentUrl;
    },
    onError: (err: unknown) => {
      const e = err as { response?: { status?: number; data?: { message?: string } } };
      setError(e?.response?.data?.message || "Checkout failed. Please try again.");
    },
  });

  if (!isAuthenticated) {
    return <div className="px-4 py-20 text-center"><p className="mb-4 text-zinc-500">Sign in to view your cart</p><Link href="/login" className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white">Sign In</Link></div>;
  }
  if (isLoading) return <div className="mx-auto max-w-2xl animate-pulse px-4 py-12"><div className="mb-4 h-8 w-32 rounded bg-zinc-100"/><div className="space-y-3"><div className="h-24 rounded-xl bg-zinc-100"/></div></div>;
  if (!cart || cart.items.length === 0) {
    return <div className="px-4 py-20 text-center"><ShoppingCart className="mx-auto mb-4 h-12 w-12 text-zinc-300"/><p className="text-lg font-semibold text-zinc-900">Your cart is empty</p><Link href="/" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900"><ArrowLeft className="h-4 w-4"/> Continue shopping</Link></div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/" className="mb-6 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="h-4 w-4"/> Continue shopping</Link>
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-zinc-900">Shopping Cart</h1>

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <XCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600"/>
          <div><p className="text-sm font-medium text-red-800">Payment Error</p><p className="text-sm text-red-700">{error}</p></div>
        </div>
      )}

      <div className="space-y-3">
        {cart.items.map((item) => (
          <div key={item.id} className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4">
            <div>
              <p className="font-medium text-zinc-900">{item.productNameSnapshot}</p>
              <p className="mt-0.5 text-sm text-zinc-500">${item.priceSnapshot.toFixed(2)} &times; {item.quantity} = <span className="font-semibold text-zinc-900">${item.subTotal.toFixed(2)}</span></p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-lg border border-zinc-200">
                <button onClick={() => qtyMutation.mutate({ id: item.id, qty: item.quantity - 1 })} disabled={item.quantity <= 1 || qtyMutation.isPending} className="px-2 py-1 text-zinc-500 hover:text-zinc-900 disabled:opacity-30"><Minus className="h-3 w-3"/></button>
                <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                <button onClick={() => qtyMutation.mutate({ id: item.id, qty: item.quantity + 1 })} disabled={qtyMutation.isPending} className="px-2 py-1 text-zinc-500 hover:text-zinc-900 disabled:opacity-30"><Plus className="h-3 w-3"/></button>
              </div>
              <button onClick={() => removeMutation.mutate(item.id)} disabled={removeMutation.isPending} className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600">
                {removeMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin"/> : <Trash2 className="h-4 w-4"/>}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-zinc-500">Order Total</span>
          <span className="text-xl font-bold text-zinc-900">${cart.totalCartPrice.toFixed(2)}</span>
        </div>
        <button onClick={() => checkoutMutation.mutate(undefined as void)} disabled={checkoutMutation.isPending} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50">
          {checkoutMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin"/> : <CreditCard className="h-4 w-4"/>}
          {checkoutMutation.isPending ? "Redirecting to VNPay..." : "Pay with VNPay"}
        </button>
      </div>
    </div>
  );
}
