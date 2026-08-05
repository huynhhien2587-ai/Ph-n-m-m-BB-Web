import { NextRequest, NextResponse } from "next/server";
import { verifyVnpaySignature } from "@/lib/payments/vnpay";
import { markOrderPaid } from "@/lib/payments/mark-paid";

// VNPay gọi IPN bằng GET với query string, và yêu cầu response JSON đúng format
// { RspCode, Message } — KHÔNG phải response tùy ý.
export async function GET(req: NextRequest) {
  const query = Object.fromEntries(req.nextUrl.searchParams.entries());
  const result = verifyVnpaySignature(query);

  if (!result.isValid) {
    return NextResponse.json({ RspCode: "97", Message: "Invalid signature" });
  }

  const outcome = await markOrderPaid("vnpay", result);
  if (!outcome.ok) {
    if (outcome.reason === "amount_mismatch") {
      return NextResponse.json({ RspCode: "04", Message: "Invalid amount" });
    }
    return NextResponse.json({ RspCode: "01", Message: "Order not found" });
  }

  return NextResponse.json({ RspCode: "00", Message: "Confirm Success" });
}
