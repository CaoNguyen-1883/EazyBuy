"use client";

import { useAuthStore } from "@/stores/auth-store";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  ShoppingBag,
  ShieldAlert,
  Tag,
} from "lucide-react";
import { AuthWidget } from "@/components/auth-widget";

const SIDEBAR_LINKS = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tag },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAuthenticated } = useAuthStore();

  // Strict role gate
  if (!isAuthenticated || !user || user.role !== "ADMIN") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-red-50">
            <ShieldAlert className="h-10 w-10 text-red-600" />
          </div>
          <h1 className="mb-2 text-2xl font-bold tracking-tight text-zinc-900">
            403 — Access Denied
          </h1>
          <p className="mb-8 text-sm text-zinc-500">
            You do not have permission to access the admin area. This area is
            restricted to administrators only.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
          >
            <ShoppingBag className="h-4 w-4" />
            Back to Store
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="flex w-64 flex-col border-r border-zinc-200 bg-white">
        {/* Brand */}
        <Link
          href="/admin/dashboard"
          className="flex items-center gap-2.5 border-b border-zinc-200 px-6 py-5"
        >
          <ShoppingBag className="h-5 w-5 text-zinc-900" />
          <span className="text-lg font-bold tracking-tight text-zinc-900">
            EazyBuy
          </span>
        </Link>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
            Management
          </p>
          {SIDEBAR_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
            >
              <link.icon className="h-4 w-4" />
              {link.label}
            </Link>
          ))}
        </nav>

        {/* User footer */}
        <div className="border-t border-zinc-200 px-6 py-4">
          <AuthWidget />
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto bg-zinc-50">
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
