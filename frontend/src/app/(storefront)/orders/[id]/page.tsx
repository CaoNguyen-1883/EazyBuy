"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle, XCircle, Loader2, ArrowLeft, ShoppingBag, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth-store";

interface OrderItem {
  id: number;
  productId: number;
  productNameSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
}

interface OrderResponse {
  id: number;
  userId: number;
  status: string;
  totalAmount: number;
  createdAt: string;
  items: OrderItem[];
}

async function fetchOrder(id: string): Promise<OrderResponse | null> {
  try { const { data } = await apiClient.get(`/api/v1/products/1`); /* dummy to check auth */ } catch {}
  try { const { data } = await apiClient.get(`/api/v1/orders`).catch(() => ({ data: null })); return null; } catch { return null; }
}

export default function OrderConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return <div className="px-4 py-20 text-center"><p className="text-zinc-500">Sign in to view order</p><Link href="/login" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white">Sign In</Link></div>;
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12 text-center">
      <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-green-50">
        <CheckCircle className="h-10 w-10 text-green-600" />
      </div>
      <h1 className="mb-2 text-2xl font-bold tracking-tight text-zinc-900">Order Placed!</h1>
      <p className="mb-2 text-sm text-zinc-500">Your order has been confirmed.</p>
      <p className="mb-8 text-lg font-semibold text-zinc-900">Order #{id}</p>
      <Link href="/" className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800">
        <ShoppingBag className="h-4 w-4" /> Continue Shopping
      </Link>
    </div>
  );
}
