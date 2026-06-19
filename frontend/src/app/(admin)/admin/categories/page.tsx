"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Loader2, Trash2, Pencil, Check, X, Tag } from "lucide-react";
import { useState, useEffect } from "react";

interface Category { id: number; name: string; code: string; description: string | null; }

async function fetchCategories(): Promise<Category[]> {
  const { data } = await apiClient.get("/api/v1/categories"); return data;
}
async function createCategory(p: { name: string; code: string; description: string }) {
  await apiClient.post("/api/v1/categories", p);
}
async function updateCategory(id: number, p: { name: string; code: string; description: string }) {
  await apiClient.put(`/api/v1/categories/${id}`, p);
}
async function deleteCategory(id: number) {
  await apiClient.delete(`/api/v1/categories/${id}`);
}

const schema = z.object({
  name: z.string().min(1, "Required"),
  code: z.string().min(1, "Required").max(100),
  description: z.string().optional(),
});

type CategoryForm = z.infer<typeof schema>;

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  const { data: categories, isLoading } = useQuery({ queryKey: ["admin-categories"], queryFn: fetchCategories });

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<CategoryForm>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", code: "", description: "" },
  });

  const createMut = useMutation({
    mutationFn: createCategory,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-categories"] }); reset(); setShowForm(false); setEditingId(null); setMsg("Category created!"); setTimeout(() => setMsg(""), 3000); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: CategoryForm }) => updateCategory(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-categories"] }); reset(); setShowForm(false); setEditingId(null); setMsg("Category updated!"); setTimeout(() => setMsg(""), 3000); },
  });

  const deleteMut = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-categories"] }); },
  });

  const items = categories ?? [];

  const onSubmit = (data: CategoryForm) => {
    if (editingId) {
      updateMut.mutate({ id: editingId, data });
    } else {
      createMut.mutate(data);
    }
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setValue("name", cat.name);
    setValue("code", cat.code);
    setValue("description", cat.description ?? "");
    setShowForm(true);
  };

  const startAdd = () => {
    setEditingId(null);
    reset({ name: "", code: "", description: "" });
    setShowForm(true);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    reset();
  };

  const isPending = createMut.isPending || updateMut.isPending;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight text-zinc-900">Categories</h1><p className="mt-1 text-sm text-zinc-500">{items.length} categories</p></div>
        <button onClick={startAdd} className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"><Plus className="h-4 w-4"/> Add Category</button>
      </div>

      {msg && <div className="mb-4 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700"><Check className="h-4 w-4"/>{msg}</div>}

      {showForm && (
        <form onSubmit={handleSubmit(onSubmit)} className="mb-6 rounded-xl border border-zinc-200 bg-white p-6">
          <h3 className="mb-4 font-semibold text-zinc-900">{editingId ? `Edit Category #${editingId}` : "New Category"}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1 block text-xs font-medium text-zinc-500">Name</label><input {...register("name")} className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"/>{errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}</div>
            <div><label className="mb-1 block text-xs font-medium text-zinc-500">Code</label><input {...register("code")} className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"/>{errors.code && <p className="mt-1 text-xs text-red-600">{errors.code.message}</p>}</div>
          </div>
          <div className="mt-4"><label className="mb-1 block text-xs font-medium text-zinc-500">Description</label><input {...register("description")} className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"/></div>
          <div className="mt-4 flex gap-3">
            <button type="submit" disabled={isPending} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50">{isPending ? <Loader2 className="mr-1 inline h-3 w-3 animate-spin"/> : null} {editingId ? "Update" : "Save"}</button>
            <button type="button" onClick={cancelForm} className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900">Cancel</button>
          </div>
        </form>
      )}

      {isLoading ? <div className="animate-pulse space-y-2"><div className="h-12 rounded bg-zinc-100"/><div className="h-12 rounded bg-zinc-100"/></div> : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold uppercase text-zinc-500"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Code</th><th className="px-4 py-3">Description</th><th className="px-4 py-3 w-20"></th></tr></thead>
            <tbody className="divide-y divide-zinc-100">
              {items.map((c) => (
                <tr key={c.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-medium text-zinc-900">{c.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">{c.code}</td>
                  <td className="px-4 py-3 text-zinc-500">{c.description ?? "—"}</td>
                  <td className="px-4 py-3 flex gap-1">
                    <button onClick={() => startEdit(c)} title="Edit" className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"><Pencil className="h-4 w-4"/></button>
                    <button onClick={() => { if (confirm(`Delete ${c.name}?`)) deleteMut.mutate(c.id); }} title="Delete" className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4"/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 && <div className="flex items-center justify-center gap-2 py-12 text-zinc-400"><Tag className="h-5 w-5"/> No categories</div>}
        </div>
      )}
    </div>
  );
}
