import { NextRequest, NextResponse } from "next/server";
import { verifyMomoRedirect } from "@/lib/payments/momo";

// Đây là nơi trình duyệt của khách quay lại sau khi thanh toán MoMo — chỉ để
// hiển thị UI, KHÔNG dùng để chốt trạng thái đơn hàng (dùng IPN cho việc đó,
// vì trình duyệt có thể đóng tab/mất mạng trước khi redirect xong).
export async function GET(req: NextRequest) {
  const query = Object.fromEntries(req.nextUrl.searchParams.entries());
  const result = verifyMomoRedirect(query);

  const status = result.isValid && result.isSuccess ? "success" : "failed";
  return NextResponse.redirect(new URL(`/order-status/${result.orderId}?result=${status}`, req.url));
}
