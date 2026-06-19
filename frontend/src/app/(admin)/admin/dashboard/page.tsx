"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import {
  TrendingUp,
  ShoppingCart,
  AlertTriangle,
  Package,
} from "lucide-react";

// -----------------------------------------------------------
// Types
// -----------------------------------------------------------
interface DashboardStats {
  totalRevenue: number;
  activeOrders: number;
  lowStockProducts: number;
  totalProducts: number;
}

// -----------------------------------------------------------
// API
// -----------------------------------------------------------
async function fetchDashboardStats(): Promise<DashboardStats> {
  // Aggregate from multiple endpoints
  const [ordersRes, productsRes] = await Promise.all([
    apiClient.get("/api/v1/orders").catch(() => ({ data: [] })),
    apiClient
      .get("/api/v1/products?size=100")
      .catch(() => ({ data: { content: [] } })),
  ]);

  const orders: { totalAmount: number; status: string }[] =
    ordersRes.data?.content ?? [];
  const products: { stockQuantity: number }[] =
    productsRes.data?.content ?? [];

  return {
    totalRevenue: orders
      .filter((o) => o.status === "CONFIRMED")
      .reduce((sum, o) => sum + o.totalAmount, 0),
    activeOrders: orders.filter((o) => o.status === "CONFIRMED").length,
    lowStockProducts: products.filter((p) => p.stockQuantity < 10).length,
    totalProducts: products.length,
  };
}

// -----------------------------------------------------------
// Components
// -----------------------------------------------------------
interface KpiCardProps {
  title: string;
  value: string;
  description: string;
  icon: React.ElementType;
  accent: "default" | "amber" | "red";
}

const ACCENT_STYLES = {
  default: {
    bg: "bg-zinc-100",
    text: "text-zinc-700",
    icon: "text-zinc-600",
  },
  amber: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    icon: "text-amber-600",
  },
  red: {
    bg: "bg-red-50",
    text: "text-red-700",
    icon: "text-red-600",
  },
};

function KpiCard({ title, value, description, icon: Icon, accent }: KpiCardProps) {
  const styles = ACCENT_STYLES[accent];

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm font-medium text-zinc-500">{title}</span>
        <div className={`rounded-xl p-2.5 ${styles.bg}`}>
          <Icon className={`h-5 w-5 ${styles.icon}`} />
        </div>
      </div>
      <p className="mb-1 text-2xl font-bold tracking-tight text-zinc-900">
        {value}
      </p>
      <p className={`text-xs font-medium ${styles.text}`}>{description}</p>
    </div>
  );
}

function KpiSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-zinc-200 bg-white p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="h-4 w-24 rounded bg-zinc-100" />
        <div className="h-10 w-10 rounded-xl bg-zinc-100" />
      </div>
      <div className="mb-1 h-8 w-32 rounded bg-zinc-100" />
      <div className="h-3 w-20 rounded bg-zinc-100" />
    </div>
  );
}

// -----------------------------------------------------------
// Page
// -----------------------------------------------------------
export default function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-dashboard-stats"],
    queryFn: fetchDashboardStats,
    refetchInterval: 30_000,
  });

  const stats = data ?? {
    totalRevenue: 0,
    activeOrders: 0,
    lowStockProducts: 0,
    totalProducts: 0,
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Overview of your store performance.
        </p>
      </div>

      {/* KPI Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <KpiSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Total Revenue"
            value={`$${stats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            description="From confirmed orders"
            icon={TrendingUp}
            accent="default"
          />
          <KpiCard
            title="Active Orders"
            value={String(stats.activeOrders)}
            description="Confirmed and processing"
            icon={ShoppingCart}
            accent="default"
          />
          <KpiCard
            title="Low Stock Alerts"
            value={String(stats.lowStockProducts)}
            description={stats.lowStockProducts > 0 ? "Needs restock" : "All stocked up"}
            icon={AlertTriangle}
            accent={stats.lowStockProducts > 0 ? "amber" : "default"}
          />
          <KpiCard
            title="Total Products"
            value={String(stats.totalProducts)}
            description="In catalog"
            icon={Package}
            accent="default"
          />
        </div>
      )}
    </div>
  );
}
