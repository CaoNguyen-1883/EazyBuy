"use client";

import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { CheckCircle, XCircle, Loader2, ShoppingBag, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

interface VerifyResult {
  paid: boolean;
  orderId: number | null;
  transactionNo: string | null;
}

async function verifyPayment(params: Record<string, string>): Promise<VerifyResult> {
  const searchParams = new URLSearchParams(params);
  const { data } = await apiClient.get(`/api/v1/payments/verify?${searchParams.toString()}`);
  return data;
}

function CallbackContent() {
  const searchParams = useSearchParams();
  const params: Record<string, string> = {};
  searchParams.forEach((value, key) => { params[key] = value; });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["vnpay-verify", params],
    queryFn: () => verifyPayment(params),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-zinc-400" />
          <p className="text-sm font-medium text-zinc-600">Đang xác thực giao dịch an toàn với VNPay...</p>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8">
          <XCircle className="mx-auto mb-4 h-12 w-12 text-red-500" />
          <h2 className="mb-2 text-lg font-bold text-red-800">Lỗi xác thực</h2>
          <p className="mb-6 text-sm text-red-700">Không thể xác thực giao dịch. Vui lòng thử lại.</p>
          <Link href="/cart" className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700"><ArrowLeft className="h-4 w-4" /> Quay lại giỏ hàng</Link>
        </div>
      </div>
    );
  }

  const vnpAmount = searchParams.get("vnp_Amount");
  const vndAmount = vnpAmount ? (Number(vnpAmount) / 100).toLocaleString("vi-VN") : null;
  const usdAmount = vnpAmount ? (Number(vnpAmount) / 100 / 25500).toFixed(2) : null;

  if (data.paid) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-2xl border border-green-200 bg-white p-8 shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <h2 className="mb-1 text-xl font-bold text-zinc-900">Thanh toán thành công!</h2>
          <p className="mb-2 text-sm text-zinc-500">Đơn hàng #{data.orderId}</p>
          {vndAmount && (
            <div className="mb-2 rounded-lg bg-zinc-50 px-4 py-3">
              <p className="text-xs text-zinc-500">Tổng thanh toán</p>
              <p className="text-lg font-bold text-zinc-900">{vndAmount} VNĐ</p>
              {usdAmount && <p className="text-xs text-zinc-400">~ ${usdAmount} USD</p>}
            </div>
          )}
          {data.transactionNo && <p className="mb-6 text-xs text-zinc-400">Mã giao dịch: {data.transactionNo}</p>}
          <Link href="/" className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800"><ShoppingBag className="h-4 w-4" /> Tiếp tục mua sắm</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8">
        <XCircle className="mx-auto mb-4 h-12 w-12 text-red-500" />
        <h2 className="mb-2 text-lg font-bold text-red-800">Giao dịch thất bại hoặc bị hủy</h2>
        <p className="mb-6 text-sm text-red-700">Thanh toán không thành công. Vui lòng thử lại.</p>
        <Link href="/cart" className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700"><ArrowLeft className="h-4 w-4" /> Quay lại giỏ hàng</Link>
      </div>
    </div>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-zinc-400" /></div>}>
      <CallbackContent />
    </Suspense>
  );
}
