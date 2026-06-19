"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";
import { useParams, useRouter } from "next/navigation";
import { ShoppingCart, Loader2, AlertTriangle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface Product {
  id: number;
  name: string;
  sku: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  categoryName: string;
  isActive: boolean;
  stockQuantity: number;
}

async function fetchProduct(id: string): Promise<Product> {
  const { data } = await apiClient.get(`/api/v1/products/${id}`);
  return data;
}

async function addToCart(productId: number, quantity: number) {
  await apiClient.post("/api/v1/cart/items", { productId, quantity });
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState(1);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", id],
    queryFn: () => fetchProduct(id),
  });

  const addMutation = useMutation({
    mutationFn: () => addToCart(Number(id), quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      router.push("/cart");
    },
  });

  const handleAddToCart = () => {
    if (!isAuthenticated) { router.push("/login"); return; }
    addMutation.mutate();
  };

  if (isLoading) return <div className="mx-auto max-w-3xl animate-pulse px-4 py-12"><div className="mb-6 h-8 w-48 rounded bg-zinc-100"/><div className="mb-4 h-64 rounded-2xl bg-zinc-100"/></div>;

  if (!product) return <div className="px-4 py-20 text-center text-zinc-500">Product not found</div>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/" className="mb-6 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="h-4 w-4"/> Back to catalog</Link>
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
        <div className="grid gap-8 sm:grid-cols-2">
          <div className="flex aspect-square items-center justify-center rounded-xl bg-zinc-50">
            {product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="h-full w-full rounded-xl object-cover"/> : <ShoppingCart className="h-16 w-16 text-zinc-200"/>}
          </div>
          <div>
            <span className="text-xs font-medium text-zinc-400">{product.categoryName}</span>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900">{product.name}</h1>
            <p className="mt-4 text-3xl font-bold text-zinc-900">${product.price.toFixed(2)}</p>
            {product.description && <p className="mt-4 text-sm leading-relaxed text-zinc-600">{product.description}</p>}
            <div className="mt-4 flex items-center gap-2 text-sm">
              <span className="text-zinc-500">Stock:</span>
              <span className={product.stockQuantity > 0 ? "font-medium text-green-700" : "font-medium text-red-600"}>{product.stockQuantity > 0 ? `${product.stockQuantity} available` : "Out of stock"}</span>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center rounded-lg border border-zinc-200">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-3 py-2 text-zinc-500 hover:text-zinc-900">−</button>
                <span className="w-10 text-center text-sm font-medium">{quantity}</span>
                <button onClick={() => setQuantity(quantity + 1)} className="px-3 py-2 text-zinc-500 hover:text-zinc-900">+</button>
              </div>
              <button onClick={handleAddToCart} disabled={addMutation.isPending || product.stockQuantity === 0} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50">
                {addMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin"/> : <ShoppingCart className="h-4 w-4"/>} Add to Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
