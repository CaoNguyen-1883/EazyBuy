"use client";

import { useAuthStore } from "@/stores/auth-store";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, User, UserPlus } from "lucide-react";

export function AuthWidget() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/register"
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          <UserPlus className="h-4 w-4" />
          Register
        </Link>
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="hidden flex-col items-end sm:flex">
        <span className="text-sm font-medium text-zinc-900">{user.email}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
            user.role === "ADMIN"
              ? "bg-amber-100 text-amber-700"
              : "bg-zinc-100 text-zinc-600"
          }`}
        >
          {user.role}
        </span>
      </div>
      <Link href="/profile" className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700" title="My Profile">
        <User className="h-4 w-4" />
      </Link>
      <button
        onClick={handleLogout}
        className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
        title="Logout"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}
