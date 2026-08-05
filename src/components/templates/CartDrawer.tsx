"use client";

import { useState } from "react";
import { ShoppingBag, X, Plus, Minus, Landmark, Wallet } from "lucide-react";
import { useCart } from "./CartContext";
import { createOrder } from "@/app/actions/orders";
import { initiatePayment } from "@/app/actions/payments";
import type { PaymentProvider } from "@/lib/payments/types";

const PAYMENT_OPTIONS: { id: PaymentProvider; label: string }[] = [
  { id: "vnpay", label: "VNPay" },
  { id: "momo", label: "Ví MoMo" },
  { id: "zalopay", label: "ZaloPay" },
  { id: "bank_transfer", label: "Chuyển khoản ngân hàng" },
];

export default function CartDrawer({ siteId, color }: { siteId: string; color: string }) {
  const { items, products, changeQty, clearCart, totalQty, totalAmount, isOpen, setOpen } = useCart();
  const [step, setStep] = useState<"cart" | "form" | "payment" | "qr">("cart");
  const [form, setForm] = useState({ customerName: "", customerEmail: "", customerPhone: "" });
  const [orderId, setOrderId] = useState<string | null>(null);
  const [qrInfo, setQrInfo] = useState<{ qrImageUrl: string; note: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const entries = Object.entries(items);

  async function handleCreateOrder(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const order = await createOrder({
        siteId,
        items: entries.map(([productId, qty]) => ({ productId, qty })),
        ...form,
      });
      setOrderId(order.id);
      clearCart(); // đơn đã được ghi nhận trong DB, giỏ hàng trên trình duyệt không cần giữ nữa
      setStep("payment");
    } catch (err: any) {
      setError(err.message ?? "Đặt hàng thất bại, thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleChoosePayment(provider: PaymentProvider) {
    if (!orderId) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await initiatePayment(orderId, provider);
      if (result.type === "redirect") {
        window.location.href = result.url; // sang trang cổng thanh toán
      } else {
        setQrInfo({ qrImageUrl: result.qrImageUrl, note: result.note });
        setStep("qr");
      }
    } catch (err: any) {
      setError(err.message ?? "Không khởi tạo được thanh toán.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="relative">
        <ShoppingBag size={20} />
        {totalQty > 0 && (
          <span className="absolute -top-2 -right-2 text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold text-white" style={{ backgroundColor: color }}>
            {totalQty}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setOpen(false)}>
          <div className="w-full max-w-sm bg-white h-full p-5 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold">
                {step === "form" ? "Thông tin đặt hàng" : step === "payment" ? "Chọn cách thanh toán" : step === "qr" ? "Quét mã chuyển khoản" : "Giỏ hàng"}
              </h3>
              <button onClick={() => setOpen(false)}><X size={18} /></button>
            </div>

            {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

            {step === "cart" && (
              <>
                {entries.length === 0 && <p className="text-sm text-gray-400">Giỏ hàng đang trống.</p>}
                <div className="space-y-3 mb-4">
                  {entries.map(([id, qty]) => {
                    const p = products.find((p) => p.id === id);
                    if (!p) return null;
                    return (
                      <div key={id} className="flex justify-between items-center text-sm">
                        <div>
                          <p className="font-semibold">{p.name}</p>
                          <p className="text-xs text-gray-400">{p.price.toLocaleString("vi-VN")}đ</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => changeQty(id, -1)} className="w-6 h-6 rounded border flex items-center justify-center"><Minus size={10} /></button>
                          <span>{qty}</span>
                          <button onClick={() => changeQty(id, 1)} className="w-6 h-6 rounded border flex items-center justify-center"><Plus size={10} /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {entries.length > 0 && (
                  <>
                    <div className="flex justify-between text-sm font-semibold border-t pt-3 mb-4">
                      <span>Tổng cộng</span>
                      <span>{totalAmount.toLocaleString("vi-VN")}đ</span>
                    </div>
                    <button onClick={() => setStep("form")} className="w-full py-2.5 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: color }}>
                      Đặt hàng
                    </button>
                  </>
                )}
              </>
            )}

            {step === "form" && (
              <form onSubmit={handleCreateOrder} className="space-y-3">
                <input required placeholder="Họ tên" value={form.customerName}
                  onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm" />
                <input required type="email" placeholder="Email" value={form.customerEmail}
                  onChange={(e) => setForm((f) => ({ ...f, customerEmail: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm" />
                <input required placeholder="Số điện thoại" value={form.customerPhone}
                  onChange={(e) => setForm((f) => ({ ...f, customerPhone: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm" />
                <div className="flex justify-between text-sm font-semibold pt-2">
                  <span>Tổng cộng</span>
                  <span>{totalAmount.toLocaleString("vi-VN")}đ</span>
                </div>
                <button type="submit" disabled={submitting} className="w-full py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50" style={{ backgroundColor: color }}>
                  {submitting ? "Đang xử lý..." : "Tiếp tục thanh toán"}
                </button>
              </form>
            )}

            {step === "payment" && (
              <div className="space-y-2">
                {PAYMENT_OPTIONS.map((opt) => (
                  <button key={opt.id} disabled={submitting} onClick={() => handleChoosePayment(opt.id)}
                    className="w-full flex items-center gap-3 border rounded-lg p-3 text-sm font-semibold hover:border-gray-400 disabled:opacity-50">
                    {opt.id === "bank_transfer" ? <Landmark size={18} /> : <Wallet size={18} />}
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {step === "qr" && qrInfo && (
              <div className="text-center space-y-3">
                <img src={qrInfo.qrImageUrl} alt="Mã QR chuyển khoản" className="w-full rounded-lg border" />
                <p className="text-xs text-gray-500">{qrInfo.note}</p>
                {orderId && (
                  <a href={`/order-status/${orderId}`} className="block text-xs font-semibold underline" style={{ color }}>
                    Xem trạng thái đơn hàng
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
