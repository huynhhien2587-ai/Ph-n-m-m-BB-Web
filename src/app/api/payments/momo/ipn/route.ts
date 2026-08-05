import { NextRequest, NextResponse } from "next/server";
import { verifyMomoIpn } from "@/lib/payments/momo";
import { markOrderPaid } from "@/lib/payments/mark-paid";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const result = verifyMomoIpn(body);

  if (!result.isValid) {
    return NextResponse.json({ message: "Invalid signature" }, { status: 400 });
  }

  const outcome = await markOrderPaid("momo", result);
  if (!outcome.ok && outcome.reason === "amount_mismatch") {
    return NextResponse.json({ message: "Invalid amount" }, { status: 400 });
  }
  return NextResponse.json({ message: "Confirm Success" }); // MoMo chỉ cần 204/200
}
