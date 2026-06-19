"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Loader2, Package, Check, Pencil } from "lucide-react";
import { useState } from "react";
import { ImageUploader } from "@/components/ui/image-uploader";

interface Product {
  id: number; name: string; sku: string; price: number; categoryName: string;
  categoryId?: number; isActive: boolean; stockQuantity?: number; imageUrl?: string | null;
  description?: string | null;
}
interface ProductsPage { content: Product[]; totalElements: number; totalPages: number; number: number; }

async function fetchProducts(page: number): Promise<ProductsPage> {
  const { data } = await apiClient.get(`/api/v1/products?page=${page}&size=10`); return data;
}
async function createProduct(p: { name: string; sku: string; price: number; categoryId: number; description?: string; imageUrl?: string; stockQuantity?: number }) {
  await apiClient.post("/api/v1/products", p);
}
async function updateProduct(id: number, p: { name: string; sku: string; price: number; categoryId: number; description?: string; imageUrl?: string; stockQuantity?: number }) {
  await apiClient.put(`/api/v1/products/${id}`, p);
}

const productSchema = z.object({
  name: z.string().min(1, "Required"),
  sku: z.string().min(1, "Required"),
  price: z.coerce.number().positive("Must be positive"),
  categoryId: z.coerce.number({ invalid_type_error: "Required" }).positive(),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  stockQuantity: z.coerce.number().int().optional(),
});

type ProductForm = z.infer<typeof productSchema>;

function ProductThumb({ url, name }: { url?: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return <div className="flex h-10 w-10 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50"><Package className="h-4 w-4 text-zinc-300" /></div>;
  }
  return <img src={url} alt={name} onError={() => setFailed(true)} className="h-10 w-10 rounded-md border border-zinc-200 object-cover" />;
}

function CategorySelect() {
  const { data: cats } = useQuery({
    queryKey: ["categories-select"],
    queryFn: async () => { const { data } = await apiClient.get<{id:number;name:string}[]>("/api/v1/categories"); return data; },
    staleTime: 60000,
  });
  if (!cats) return <option value="">Loading...</option>;
  return <>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</>;
}

export default function AdminProductsPage() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({ queryKey: ["admin-products", page], queryFn: () => fetchProducts(page) });
  const { register, handleSubmit, reset, setValue, control, formState: { errors } } = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: { name: "", sku: "", price: 0, categoryId: 1, description: "", imageUrl: "", stockQuantity: undefined },
  });

  const createMut = useMutation({
    mutationFn: createProduct,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-products"] }); reset(); setShowForm(false); setEditingId(null); setMsg("Product created!"); setTimeout(() => setMsg(""), 3000); },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ProductForm }) => updateProduct(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-products"] }); reset(); setShowForm(false); setEditingId(null); setMsg("Product updated!"); setTimeout(() => setMsg(""), 3000); },
  });

  const products = data?.content ?? [];
  const isPending = createMut.isPending || updateMut.isPending;

  const onSubmit = (d: ProductForm) => {
    if (editingId) { updateMut.mutate({ id: editingId, data: d }); }
    else { createMut.mutate(d); }
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setValue("name", p.name);
    setValue("sku", p.sku);
    setValue("price", p.price);
    setValue("categoryId", p.categoryId ?? 1);
    setValue("imageUrl", p.imageUrl ?? "");
    setValue("description", p.description ?? "");
    setValue("stockQuantity", p.stockQuantity ?? (undefined as unknown as number));
    setShowForm(true);
  };
  const startAdd = () => { setEditingId(null); reset({ name: "", sku: "", price: 0, categoryId: 1, description: "", imageUrl: "", stockQuantity: undefined }); setShowForm(true); };
  const cancel = () => { setShowForm(false); setEditingId(null); reset(); };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight text-zinc-900">Products</h1><p className="mt-1 text-sm text-zinc-500">{products.length} items</p></div>
        <button onClick={startAdd} className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"><Plus className="h-4 w-4"/> New Product</button>
      </div>

      {msg && <div className="mb-4 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700"><Check className="h-4 w-4"/>{msg}</div>}

      {showForm && (
        <form onSubmit={handleSubmit(onSubmit)} className="mb-6 rounded-xl border border-zinc-200 bg-white p-6">
          <h3 className="mb-4 font-semibold text-zinc-900">{editingId ? `Edit Product #${editingId}` : "New Product"}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1 block text-xs font-medium text-zinc-500">Name</label><input {...register("name")} className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"/>{errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}</div>
            <div><label className="mb-1 block text-xs font-medium text-zinc-500">SKU</label><input {...register("sku")} className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"/>{errors.sku && <p className="mt-1 text-xs text-red-600">{errors.sku.message}</p>}</div>
            <div><label className="mb-1 block text-xs font-medium text-zinc-500">Price</label><input type="number" step="0.01" {...register("price")} className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"/>{errors.price && <p className="mt-1 text-xs text-red-600">{errors.price.message}</p>}</div>
            <div><label className="mb-1 block text-xs font-medium text-zinc-500">Category</label><select {...register("categoryId")} className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm bg-white"><CategorySelect /></select>{errors.categoryId && <p className="mt-1 text-xs text-red-600">{errors.categoryId.message}</p>}</div>
            <div><label className="mb-1 block text-xs font-medium text-zinc-500">Stock Qty</label><input type="number" {...register("stockQuantity")} className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"/></div>
            <div className="sm:col-span-2"><label className="mb-1 block text-xs font-medium text-zinc-500">Description</label><textarea rows={2} {...register("description")} className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm" /></div>
            <div className="sm:col-span-2"><label className="mb-1 block text-xs font-medium text-zinc-500">Product Image</label><Controller name="imageUrl" control={control} render={({ field }) => <ImageUploader value={field.value} onChange={field.onChange} />} /></div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button type="submit" disabled={isPending} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50">{isPending ? <Loader2 className="mr-1 inline h-3 w-3 animate-spin"/> : null} {editingId ? "Update" : "Save"}</button>
            <button type="button" onClick={cancel} className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900">Cancel</button>
          </div>
        </form>
      )}

      {isLoading ? <div className="animate-pulse space-y-2"><div className="h-12 rounded bg-zinc-100"/><div className="h-12 rounded bg-zinc-100"/></div> : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold uppercase text-zinc-500"><tr><th className="px-4 py-3 w-12"></th><th className="px-4 py-3">Name</th><th className="px-4 py-3">SKU</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 w-10"></th></tr></thead>
            <tbody className="divide-y divide-zinc-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3"><ProductThumb url={p.imageUrl} name={p.name} /></td>
                  <td className="px-4 py-3 font-medium text-zinc-900">
                    {p.name}
                    {p.description && <p className="text-xs text-zinc-400 truncate max-w-[200px]">{p.description}</p>}
                  </td>
                  <td className="px-4 py-3 text-zinc-500">{p.sku}</td>
                  <td className="px-4 py-3 text-zinc-900">${p.price.toFixed(2)}</td>
                  <td className="px-4 py-3"><span className={p.stockQuantity && p.stockQuantity < 10 ? "text-amber-600 font-medium" : "text-zinc-600"}>{p.stockQuantity ?? "—"}</span></td>
                  <td className="px-4 py-3 text-zinc-500">{p.categoryName}</td>
                  <td className="px-4 py-3"><span className={p.isActive ? "text-green-700" : "text-red-600"}>{p.isActive ? "Active" : "Inactive"}</span></td>
                  <td className="px-4 py-3"><button onClick={() => startEdit(p)} title="Edit" className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"><Pencil className="h-4 w-4"/></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {products.length === 0 && <div className="flex items-center justify-center gap-2 py-12 text-zinc-400"><Package className="h-5 w-5"/> No products</div>}
          {/* Pagination */}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 border-t border-zinc-200 px-4 py-3">
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-40">Previous</button>
              <span className="px-3 text-sm text-zinc-500">Page {page + 1} of {data.totalPages}</span>
              <button onClick={() => setPage((p) => p + 1)} disabled={page >= data.totalPages - 1} className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-40">Next</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
