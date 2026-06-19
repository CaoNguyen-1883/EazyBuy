"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth-store";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api-client";
import { Loader2, ShoppingBag, Mail, Lock } from "lucide-react";
import Link from "next/link";

// -----------------------------------------------------------
// Schema
// -----------------------------------------------------------
const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Must be a valid email"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

// -----------------------------------------------------------
// API
// -----------------------------------------------------------
interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshTokenExpiresIn: number;
}

async function loginUser(data: LoginForm): Promise<LoginResponse> {
  const res = await apiClient.post<LoginResponse>("/api/v1/auth/login", data);
  return res.data;
}

// -----------------------------------------------------------
// Page
// -----------------------------------------------------------
export default function LoginPage() {
  const router = useRouter();
  const setTokens = useAuthStore((s) => s.setTokens);
  const user = useAuthStore((s) => s.user);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const mutation = useMutation({
    mutationFn: loginUser,
    onSuccess: (data) => {
      setTokens(data.accessToken, data.refreshToken);
      // Zustand updates synchronously; read role after setTokens
      const role = useAuthStore.getState().user?.role;
      router.push(role === "ADMIN" ? "/admin/dashboard" : "/");
    },
  });

  // Already authenticated → redirect
  if (user) {
    router.replace(user.role === "ADMIN" ? "/admin/dashboard" : "/");
    return null;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm">
        {/* Brand */}
        <div className="mb-10 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <ShoppingBag className="h-7 w-7 text-zinc-900" />
            <span className="text-2xl font-bold tracking-tight text-zinc-900">
              EazyBuy
            </span>
          </Link>
          <p className="mt-2 text-sm text-zinc-500">
            Sign in to your account
          </p>
        </div>

        {/* Card */}
        <form
          onSubmit={handleSubmit((d) => mutation.mutate(d))}
          className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm"
        >
          {/* API error */}
          {mutation.isError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {(mutation.error as { response?: { data?: { message?: string } } })
                ?.response?.data?.message ?? "Login failed. Please try again."}
            </div>
          )}

          {/* Email */}
          <div className="mb-4">
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="email"
                placeholder="you@example.com"
                {...register("email")}
                className="w-full rounded-lg border border-zinc-200 py-2.5 pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-900"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Password */}
          <div className="mb-6">
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="password"
                placeholder="Enter your password"
                {...register("password")}
                className="w-full rounded-lg border border-zinc-200 py-2.5 pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-900"
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-red-600">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </button>

          <p className="mt-4 text-center text-xs text-zinc-400">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="text-zinc-900 underline">
              Create one here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
