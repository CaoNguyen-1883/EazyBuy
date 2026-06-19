"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth-store";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api-client";
import { Loader2, ShoppingBag, Mail, Lock, User, Phone } from "lucide-react";
import Link from "next/link";

const registerSchema = z.object({
  email: z.string().min(1, "Email is required").email("Must be valid"),
  password: z.string().min(6, "Minimum 6 characters"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phoneNumber: z.string().optional(),
});

type RegisterForm = z.infer<typeof registerSchema>;

interface RegisterResponse {
  accessToken: string;
  refreshToken: string;
}

async function registerUser(data: RegisterForm): Promise<RegisterResponse> {
  const res = await apiClient.post("/api/v1/auth/register", data);
  return res.data;
}

export default function RegisterPage() {
  const router = useRouter();
  const setTokens = useAuthStore((s) => s.setTokens);
  const user = useAuthStore((s) => s.user);

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const mutation = useMutation({
    mutationFn: registerUser,
    onSuccess: (data) => {
      setTokens(data.accessToken, data.refreshToken);
      router.push("/");
    },
  });

  if (user) { router.replace("/"); return null; }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2"><ShoppingBag className="h-7 w-7 text-zinc-900"/><span className="text-2xl font-bold tracking-tight text-zinc-900">EazyBuy</span></Link>
          <p className="mt-2 text-sm text-zinc-500">Create your account</p>
        </div>
        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          {mutation.isError && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{(mutation.error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Registration failed"}</div>}
          <div className="mb-4"><label className="mb-1.5 block text-sm font-medium text-zinc-700">Email</label><div className="relative"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"/><input type="email" placeholder="you@example.com" {...register("email")} className="w-full rounded-lg border border-zinc-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-zinc-900"/></div>{errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}</div>
          <div className="mb-4"><label className="mb-1.5 block text-sm font-medium text-zinc-700">Password</label><div className="relative"><Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"/><input type="password" placeholder="Min 6 characters" {...register("password")} className="w-full rounded-lg border border-zinc-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-zinc-900"/></div>{errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}</div>
          <div className="mb-4"><label className="mb-1.5 block text-sm font-medium text-zinc-700">First Name</label><div className="relative"><User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"/><input placeholder="John" {...register("firstName")} className="w-full rounded-lg border border-zinc-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-zinc-900"/></div>{errors.firstName && <p className="mt-1 text-xs text-red-600">{errors.firstName.message}</p>}</div>
          <div className="mb-4"><label className="mb-1.5 block text-sm font-medium text-zinc-700">Last Name</label><div className="relative"><User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"/><input placeholder="Doe" {...register("lastName")} className="w-full rounded-lg border border-zinc-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-zinc-900"/></div>{errors.lastName && <p className="mt-1 text-xs text-red-600">{errors.lastName.message}</p>}</div>
          <div className="mb-6"><label className="mb-1.5 block text-sm font-medium text-zinc-700">Phone (optional)</label><div className="relative"><Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"/><input placeholder="+84123456789" {...register("phoneNumber")} className="w-full rounded-lg border border-zinc-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-zinc-900"/></div></div>
          <button type="submit" disabled={mutation.isPending} className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60">{mutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin"/>Creating account...</> : "Create Account"}</button>
          <p className="mt-4 text-center text-xs text-zinc-400">Already have an account? <Link href="/login" className="text-zinc-900 underline">Sign in</Link></p>
        </form>
      </div>
    </div>
  );
}
