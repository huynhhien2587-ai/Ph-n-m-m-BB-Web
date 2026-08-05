"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { createVnpayPaymentUrl } from "@/lib/payments/vnpay";
import { createMomoPaymentUrl } from "@/lib/payments/momo";
import { createZaloPayOrder } from "@/lib/payments/zalopay";
import { createBankTransferQr } from "@/lib/payments/bank-transfer";
import type { PaymentProvider, CreatePaymentResult } from "@/lib/payments/types";

export async function initiatePayment(orderId: string, provider: PaymentProvider): Promise<CreatePaymentResult> {
  const supabase = createAdminClient();

  const { data: order, error } = await supabase.from("orders").select("*").eq("id", orderId).single();
  if (error || !order) throw new Error("Không tìm thấy đơn hàng");
  if (order.status === "paid") throw new Error("Đơn hàng đã được thanh toán");

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
  const input = { orderId: order.id, amount: order.total_amount, orderInfo: `Thanh toan don hang ${order.id.slice(0, 8)}`, ipAddr: ip };

  let result: CreatePaymentResult;
  switch (provider) {
    case "vnpay":
      result = { type: "redirect", url: createVnpayPaymentUrl(input) };
      break;
    case "momo":
      result = { type: "redirect", url: await createMomoPaymentUrl(input) };
      break;
    case "zalopay":
      result = { type: "redirect", url: await createZaloPayOrder(input) };
      break;
    case "bank_transfer":
      result = createBankTransferQr(input);
      break;
  }

  await supabase.from("payments").insert({
    order_id: order.id,
    provider,
    amount: order.total_amount,
    status: "initiated",
  });

  return result;
}

// Chuyển khoản ngân hàng không có webhook chính thức (xem ghi chú trong
// lib/payments/bank-transfer.ts) — chủ site tự xác nhận thủ công sau khi đối
// chiếu sao kê. Chỉ chủ sở hữu site chứa đơn hàng mới xác nhận được.
export async function confirmBankTransferPaid(orderId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Chưa đăng nhập");

  const admin = createAdminClient();
  const { data: order } = await admin.from("orders").select("id, site_id, status").eq("id", orderId).maybeSingle();
  if (!order) throw new Error("Không tìm thấy đơn hàng");

  // Xác thực quyền sở hữu bằng client theo RLS của user hiện tại: policy
  // "owner full access on sites" chỉ cho phép đọc site của chính user đó.
  // Nếu đơn không thuộc site nào của user, truy vấn này trả về rỗng.
  const { data: ownedSite } = await supabase.from("sites").select("id").eq("id", order.site_id).maybeSingle();
  if (!ownedSite) throw new Error("Bạn không có quyền xác nhận đơn hàng này");

  if (order.status === "paid") return { ok: true, alreadyPaid: true };

  await admin.from("orders").update({ status: "paid" }).eq("id", orderId);
  await admin
    .from("payments")
    .update({
      status: "success",
      raw_response: { manual: true, confirmedBy: user.id, confirmedAt: new Date().toISOString() },
    })
    .eq("order_id", orderId)
    .eq("provider", "bank_transfer")
    .eq("status", "initiated");

  revalidatePath("/admin/orders");
  return { ok: true, alreadyPaid: false };
}
