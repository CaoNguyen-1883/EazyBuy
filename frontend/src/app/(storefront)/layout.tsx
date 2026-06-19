import { AuthWidget } from "@/components/auth-widget";
import Link from "next/link";
import { ShoppingBag, ShoppingCart, Package, ReceiptText } from "lucide-react";

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-900"
          >
            <ShoppingBag className="h-6 w-6" />
            EazyBuy
          </Link>

          {/* Right side — Nav Links + Auth */}
          <div className="flex items-center gap-6">
            <nav className="flex items-center gap-5">
              <Link
                href="/"
                className="flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
              >
                <Package className="h-4 w-4" />
                Products
              </Link>
              <Link
                href="/cart"
                className="flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
              >
                <ShoppingCart className="h-4 w-4" />
                Cart
              </Link>
              <Link
                href="/orders"
                className="flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
              >
                <ReceiptText className="h-4 w-4" />
                Orders
              </Link>
            </nav>
            <AuthWidget />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
