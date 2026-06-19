"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";
import { useRouter } from "next/navigation";
import { ShoppingCart, Loader2, Package, Search, X } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

// -----------------------------------------------------------
// Types
// -----------------------------------------------------------
interface Product {
  id: number;
  name: string;
  sku: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  categoryId: number;
  categoryName: string;
  isActive: boolean;
  stockQuantity: number;
}

interface ProductsPage {
  content: Product[];
  totalElements: number;
  totalPages: number;
  number: number;
}

// -----------------------------------------------------------
// API functions
// -----------------------------------------------------------
interface FilterParams {
  keyword?: string;
  categoryId?: number;
  minPrice?: number;
  maxPrice?: number;
}

async function fetchProducts(page: number, filters: FilterParams): Promise<ProductsPage> {
  const params: Record<string, string | number> = { page, size: 12 };
  if (filters.keyword) params.keyword = filters.keyword;
  if (filters.categoryId) params.categoryId = filters.categoryId;
  if (filters.minPrice !== undefined && filters.minPrice > 0) params.minPrice = filters.minPrice;
  if (filters.maxPrice !== undefined && filters.maxPrice > 0) params.maxPrice = filters.maxPrice;
  const { data } = await apiClient.get<ProductsPage>("/api/v1/products", { params });
  return data;
}

async function addToCart(productId: number, quantity: number) {
  const { data } = await apiClient.post("/api/v1/cart/items", {
    productId,
    quantity,
  });
  return data;
}

// -----------------------------------------------------------
// Components
// -----------------------------------------------------------
function ProductCardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-zinc-200 bg-white p-4">
      <div className="mb-4 aspect-square w-full rounded-xl bg-zinc-100" />
      <div className="mb-2 h-4 w-3/4 rounded bg-zinc-100" />
      <div className="mb-4 h-4 w-1/3 rounded bg-zinc-100" />
      <div className="h-9 w-full rounded-lg bg-zinc-100" />
    </div>
  );
}

interface ProductCardProps {
  product: Product;
  onAddToCart: (productId: number) => void;
  isLoading: boolean;
}

function ProductCard({ product, onAddToCart, isLoading }: ProductCardProps) {
  return (
    <div className="group rounded-2xl border border-zinc-200 bg-white p-4 transition-shadow hover:shadow-md">
      {/* Image placeholder */}
      <div className="mb-4 flex aspect-square w-full items-center justify-center rounded-xl bg-zinc-50">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full rounded-xl object-cover"
          />
        ) : (
          <Package className="h-12 w-12 text-zinc-300" />
        )}
      </div>

      {/* Product info */}
      <div className="mb-1">
        <span className="text-xs font-medium text-zinc-400">
          {product.categoryName}
        </span>
      </div>
      <Link href={`/products/${product.id}`} className="mb-1 line-clamp-1 text-sm font-semibold text-zinc-900 hover:underline">
        {product.name}
      </Link>
      <p className="text-lg font-bold text-zinc-900">
        ${product.price.toFixed(2)}
      </p>
      <p className="mb-4 text-xs text-zinc-500">
        {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : "Out of stock"}
      </p>

      {/* Add to Cart */}
      <button
        onClick={() => onAddToCart(product.id)}
        disabled={isLoading}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-zinc-800 disabled:opacity-50"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ShoppingCart className="h-4 w-4" />
        )}
        Add to Cart
      </button>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <Package className="mb-4 h-16 w-16 text-zinc-300" />
      <h3 className="mb-1 text-lg font-semibold text-zinc-900">
        No products yet
      </h3>
      <p className="text-sm text-zinc-500">
        Products will appear here once added to the catalog.
      </p>
    </div>
  );
}

// -----------------------------------------------------------
// Page
// -----------------------------------------------------------
export default function ProductCatalogPage() {
  const [page, setPage] = useState(0);
  const [addingProductId, setAddingProductId] = useState<number | null>(null);
  const [keyword, setKeyword] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  const filters: FilterParams = {
    keyword: keyword || undefined,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
  };

  const { data, isLoading } = useQuery({
    queryKey: ["products", page, filters],
    queryFn: () => fetchProducts(page, filters),
  });

  const clearFilters = () => {
    setKeyword("");
    setMinPrice("");
    setMaxPrice("");
    setPage(0);
  };

  const addMutation = useMutation({
    mutationFn: (productId: number) => addToCart(productId, 1),
    onMutate: (productId) => setAddingProductId(productId),
    onSettled: () => setAddingProductId(null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  const handleAddToCart = (productId: number) => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    addMutation.mutate(productId);
  };

  const products = data?.content ?? [];
  const totalPages = (data?.totalPages && data.totalPages > 0) ? data.totalPages : 1;

  return (
    <div>
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Products</h1>
        <p className="mt-1 text-sm text-zinc-500">Browse our catalog of quality products.</p>
      </div>

      {/* Filter Bar */}
      <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-zinc-200 bg-white p-4">
        <div className="flex-1 min-w-[200px]">
          <label className="mb-1 block text-xs font-medium text-zinc-500">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              placeholder="Search products..."
              value={keyword}
              onChange={(e) => { setKeyword(e.target.value); setPage(0); }}
              className="w-full rounded-lg border border-zinc-200 py-2 pl-10 pr-3 text-sm outline-none focus:border-zinc-900"
            />
          </div>
        </div>
        <div className="w-28">
          <label className="mb-1 block text-xs font-medium text-zinc-500">Min Price</label>
          <input type="number" placeholder="Min" value={minPrice}
            onChange={(e) => { setMinPrice(e.target.value); setPage(0); }}
            className="w-full rounded-lg border border-zinc-200 py-2 px-3 text-sm outline-none focus:border-zinc-900" />
        </div>
        <div className="w-28">
          <label className="mb-1 block text-xs font-medium text-zinc-500">Max Price</label>
          <input type="number" placeholder="Max" value={maxPrice}
            onChange={(e) => { setMaxPrice(e.target.value); setPage(0); }}
            className="w-full rounded-lg border border-zinc-200 py-2 px-3 text-sm outline-none focus:border-zinc-900" />
        </div>
        {(keyword || minPrice || maxPrice) && (
          <button onClick={clearFilters} className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700">
            <X className="h-4 w-4" /> Clear
          </button>
        )}
        <span className="ml-auto text-xs text-zinc-400">{products.length} results</span>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={handleAddToCart}
                isLoading={addingProductId === product.id}
              />
            ))}
          </div>

          {/* Pagination */}
          <div className="mt-10 flex items-center justify-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="px-4 text-sm text-zinc-500">
                Page {page + 1} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= totalPages - 1}
                className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
        </>
      )}
    </div>
  );
}
