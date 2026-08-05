import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

// Endpoint nhẹ để trang /order-status/[id] poll trạng thái theo chu kỳ, chủ yếu
// dùng cho chuyển khoản ngân hàng (không có redirect từ cổng thanh toán nào cả)
// và để bắt kịp trường hợp IPN xử lý xong sau khi trình duyệt đã quay lại.
// Chỉ trả về đúng field cần thiết — KHÔNG trả toàn bộ đơn hàng qua route public này.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createAdminClient();

  const { data: order } = await supabase.from("orders").select("status").eq("id", id).maybeSingle();
  if (!order) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return NextResponse.json({ status: order.status });
}
