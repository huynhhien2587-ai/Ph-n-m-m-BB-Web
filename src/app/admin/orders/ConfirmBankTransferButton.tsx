"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { confirmBankTransferPaid } from "@/app/actions/payments";

export default function ConfirmBankTransferButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (!confirm("Xác nhận đã nhận được tiền chuyển khoản cho đơn này?")) return;
    setLoading(true);
    setError(null);
    try {
      await confirmBankTransferPaid(orderId);
      router.refresh();
    } catch (err: any) {
      setError(err.message ?? "Xác nhận thất bại, thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={handleClick}
        disabled={loading}
        className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-green-600 text-white disabled:opacity-50"
      >
        {loading ? "Đang xác nhận..." : "Đã nhận tiền"}
      </button>
      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </div>
  );
}
