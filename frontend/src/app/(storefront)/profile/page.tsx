"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, User, Mail, Phone, Check, Save, Shield } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

// -----------------------------------------------------------
// Types
// -----------------------------------------------------------
interface UserProfile {
  id: number;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  isActive: boolean;
  createdAt: string;
}

async function fetchProfile(): Promise<UserProfile> {
  const { data } = await apiClient.get("/api/v1/users/me");
  return data;
}

async function updateProfile(payload: {
  firstName: string;
  lastName: string;
  phoneNumber: string;
}) {
  const { data } = await apiClient.put("/api/v1/users/me", payload);
  return data;
}

// -----------------------------------------------------------
// Schema
// -----------------------------------------------------------
const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phoneNumber: z.string().optional().or(z.literal("")),
});

type ProfileForm = z.infer<typeof profileSchema>;

// -----------------------------------------------------------
// Page
// -----------------------------------------------------------
export default function ProfilePage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [successMsg, setSuccessMsg] = useState("");

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: fetchProfile,
    enabled: isAuthenticated,
  });

  const { register, handleSubmit, formState: { errors }, reset } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    values: profile
      ? { firstName: profile.firstName, lastName: profile.lastName, phoneNumber: profile.phoneNumber ?? "" }
      : undefined,
  });

  const updateMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      setSuccessMsg("Profile updated successfully!");
      setTimeout(() => setSuccessMsg(""), 3000);
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="px-4 py-20 text-center">
        <User className="mx-auto mb-4 h-12 w-12 text-zinc-300" />
        <p className="text-lg font-semibold text-zinc-900">Sign in to view profile</p>
        <Link href="/login" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white">Sign In</Link>
      </div>
    );
  }

  if (isLoading) {
    return <div className="mx-auto max-w-lg animate-pulse px-4 py-12"><div className="mb-4 h-8 w-32 rounded bg-zinc-100"/><div className="space-y-3"><div className="h-16 rounded-xl bg-zinc-100"/></div></div>;
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-zinc-900">My Profile</h1>

      {successMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700"><Check className="h-4 w-4"/>{successMsg}</div>
      )}

      {updateMutation.isError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{(updateMutation.error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Update failed"}</div>
      )}

      {/* View card */}
      <div className="mb-6 rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100"><User className="h-6 w-6 text-zinc-600"/></div>
          <div>
            <p className="font-semibold text-zinc-900">{profile?.firstName} {profile?.lastName}</p>
            <div className="flex items-center gap-2 text-sm text-zinc-500">
              <Mail className="h-3 w-3"/>{profile?.email}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700"><Shield className="h-3 w-3"/>{profile?.role}</span>
          {profile?.phoneNumber && <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700"><Phone className="h-3 w-3"/>{profile.phoneNumber}</span>}
          <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-green-700 bg-green-50">Active</span>
        </div>
      </div>

      {/* Edit form */}
      <form onSubmit={handleSubmit((d) => updateMutation.mutate(d))} className="rounded-2xl border border-zinc-200 bg-white p-6">
        <h3 className="mb-4 font-semibold text-zinc-900">Edit Profile</h3>
        <div className="mb-4"><label className="mb-1.5 block text-sm font-medium text-zinc-700">First Name</label><input {...register("firstName")} className="w-full rounded-lg border border-zinc-200 py-2.5 px-3 text-sm outline-none focus:border-zinc-900"/>{errors.firstName && <p className="mt-1 text-xs text-red-600">{errors.firstName.message}</p>}</div>
        <div className="mb-4"><label className="mb-1.5 block text-sm font-medium text-zinc-700">Last Name</label><input {...register("lastName")} className="w-full rounded-lg border border-zinc-200 py-2.5 px-3 text-sm outline-none focus:border-zinc-900"/>{errors.lastName && <p className="mt-1 text-xs text-red-600">{errors.lastName.message}</p>}</div>
        <div className="mb-6"><label className="mb-1.5 block text-sm font-medium text-zinc-700">Phone Number</label><input {...register("phoneNumber")} placeholder="+84123456789" className="w-full rounded-lg border border-zinc-200 py-2.5 px-3 text-sm outline-none focus:border-zinc-900"/></div>
        <button type="submit" disabled={updateMutation.isPending} className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50">{updateMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin"/>Saving...</> : <><Save className="h-4 w-4"/>Save Changes</>}</button>
      </form>
    </div>
  );
}
