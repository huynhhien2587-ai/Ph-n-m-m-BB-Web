import { NextRequest, NextResponse } from "next/server";
import { verifyVnpaySignature } from "@/lib/payments/vnpay";

// Đây là nơi trình duyệt của khách quay lại sau khi thanh toán — chỉ để hiển
// thị UI, KHÔNG dùng để chốt trạng thái đơn hàng (dùng IPN cho việc đó, vì
// return URL có thể bị người dùng đóng tab/mất kết nối trước khi redirect).
export async function GET(req: NextRequest) {
  const query = Object.fromEntries(req.nextUrl.searchParams.entries());
  const result = verifyVnpaySignature(query);

  const status = result.isValid && result.isSuccess ? "success" : "failed";
  return NextResponse.redirect(new URL(`/order-status/${result.orderId}?result=${status}`, req.url));
}
