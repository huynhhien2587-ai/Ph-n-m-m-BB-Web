import { createAdminClient } from "@/lib/supabase/server";
import type { PaymentProvider, VerifyResult } from "./types";

// Sai số cho phép khi so khớp số tiền (làm tròn/đơn vị giữa các cổng có thể lệch vài đồng)
const AMOUNT_TOLERANCE = 1;

export async function markOrderPaid(provider: PaymentProvider, result: VerifyResult) {
  const supabase = createAdminClient();

  // Idempotent: nếu đã paid rồi thì bỏ qua (cổng thanh toán có thể gọi IPN lặp lại)
  const { data: order } = await supabase.from("orders").select("status, total_amount").eq("id", result.orderId).maybeSingle();
  if (!order) return { ok: false, reason: "order_not_found" as const };
  if (order.status === "paid") return { ok: true, alreadyPaid: true };

  // Phòng thủ theo chiều sâu: dù chữ ký đã hợp lệ, vẫn đối chiếu số tiền cổng
  // thanh toán báo về với số tiền thật của đơn hàng trong DB trước khi chốt "paid".
  // Chữ ký hợp lệ chỉ đảm bảo dữ liệu không bị sửa trên đường truyền, không đảm bảo
  // nó khớp với đơn hàng nội bộ (vd: nhầm lẫn dữ liệu, tấn công phát lại lên đơn khác).
  const amountMismatch =
    result.isSuccess &&
    result.amount !== undefined &&
    Math.abs(result.amount - Number(order.total_amount)) > AMOUNT_TOLERANCE;

  if (amountMismatch) {
    await supabase
      .from("payments")
      .update({
        status: "failed",
        provider_txn_id: result.providerTxnId,
        raw_response: { ...result, error: "amount_mismatch", expected: order.total_amount },
      })
      .eq("order_id", result.orderId)
      .eq("provider", provider)
      .eq("status", "initiated");

    return { ok: false, reason: "amount_mismatch" as const };
  }

  if (result.isSuccess) {
    await supabase.from("orders").update({ status: "paid" }).eq("id", result.orderId);
  }

  await supabase
    .from("payments")
    .update({
      status: result.isSuccess ? "success" : "failed",
      provider_txn_id: result.providerTxnId,
      raw_response: result,
    })
    .eq("order_id", result.orderId)
    .eq("provider", provider)
    .eq("status", "initiated");

  return { ok: true, alreadyPaid: false };
}
