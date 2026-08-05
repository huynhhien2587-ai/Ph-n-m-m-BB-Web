import { NextRequest, NextResponse } from "next/server";
import { verifyZaloPayCallback } from "@/lib/payments/zalopay";
import { markOrderPaid } from "@/lib/payments/mark-paid";

// ZaloPay yêu cầu response đúng format { return_code, return_message }
export async function POST(req: NextRequest) {
  const body = await req.json(); // { data: string, mac: string }
  const result = verifyZaloPayCallback(body);

  if (!result.isValid) {
    return NextResponse.json({ return_code: -1, return_message: "mac not equal" });
  }

  await markOrderPaid("zalopay", result);
  return NextResponse.json({ return_code: 1, return_message: "success" });
}
