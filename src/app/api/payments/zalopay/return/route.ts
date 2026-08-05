import { NextRequest, NextResponse } from "next/server";

// Đây là nơi trình duyệt của khách quay lại sau khi thanh toán ZaloPay
// (ZALOPAY_REDIRECT_URL, gắn vào embed_data.redirecturl lúc tạo đơn) — chỉ để
// hiển thị UI, KHÔNG dùng để chốt trạng thái đơn hàng. ZaloPay không ký (mac)
// trên các query param của redirect này nên không thể verify được — trạng
// thái thật do endpoint POST /api/payments/zalopay/callback xác nhận.
//
// ZaloPay gắn thêm các query param như apptransid, status khi redirect về đây.
// apptransid có dạng "yymmdd_<orderId>".
export async function GET(req: NextRequest) {
  const appTransId = req.nextUrl.searchParams.get("apptransid") || "";
  const status = req.nextUrl.searchParams.get("status");
  const orderId = appTransId.split("_").slice(1).join("_");

  const result = status === "1" ? "success" : "pending"; // chưa chắc chắn — chờ callback POST xác nhận thật
  const target = orderId
    ? `/order-status/${orderId}?result=${result}`
    : `/order-status`;

  return NextResponse.redirect(new URL(target, req.url));
}
