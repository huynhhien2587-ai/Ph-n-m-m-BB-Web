import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, XCircle, Landmark } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import StatusPoller from "./StatusPoller";

// Trang này KHÔNG dùng RLS/anon client — khách mua hàng thường chưa đăng nhập
// (guest checkout) nên không có session để RLS xét quyền. Thay vào đó, id đơn
// hàng là UUID không thể đoán được, dùng làm "capability token": ai có link mới
// xem được, tương tự cách nhiều trang tra cứu đơn hàng khác vẫn làm.
async function getOrder(id: string) {
  const supabase = createAdminClient();

  const { data: order } = await supabase
    .from("orders")
    .select("*, sites(slug, brand_name, primary_color)")
    .eq("id", id)
    .maybeSingle();
  if (!order) return null;

  const { data: items } = await supabase
    .from("order_items")
    .select("*, products(name)")
    .eq("order_id", id);

  const { data: payments } = await supabase
    .from("payments")
    .select("*")
    .eq("order_id", id)
    .order("created_at", { ascending: false });

  return { order, items: items ?? [], payments: payments ?? [] };
}

const PROVIDER_LABEL: Record<string, string> = {
  vnpay: "VNPay",
  momo: "Ví MoMo",
  zalopay: "ZaloPay",
  bank_transfer: "Chuyển khoản ngân hàng",
};

export default async function OrderStatusPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { id } = await params;
  const { result } = await searchParams;
  const data = await getOrder(id);
  if (!data) notFound();

  const { order, items, payments } = data;
  const latestPayment = payments[0];
  const site = order.sites as { slug: string; brand_name: string; primary_color: string } | null;
  const color = site?.primary_color || "#4F46E5";

  const isPaid = order.status === "paid";
  const isFailed = order.status === "failed" || (!isPaid && result === "failed" && order.status !== "pending");
  const isPending = !isPaid && !isFailed;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <StatusPoller orderId={order.id} currentStatus={order.status} />

      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-col items-center text-center mb-6">
          {isPaid && <CheckCircle2 size={48} className="text-green-500 mb-3" />}
          {isFailed && <XCircle size={48} className="text-red-500 mb-3" />}
          {isPending && <Clock size={48} className="mb-3" style={{ color }} />}

          <h1 className="text-lg font-bold mb-1">
            {isPaid && "Thanh toán thành công"}
            {isFailed && "Thanh toán thất bại"}
            {isPending && latestPayment?.provider === "bank_transfer" && "Đang chờ xác nhận chuyển khoản"}
            {isPending && latestPayment?.provider !== "bank_transfer" && "Đang xử lý thanh toán"}
          </h1>

          <p className="text-sm text-gray-500">
            {isPaid && "Cảm ơn bạn đã đặt hàng! Đơn hàng của bạn đã được ghi nhận."}
            {isFailed && "Giao dịch không thành công hoặc đã bị huỷ. Bạn có thể thử lại."}
            {isPending && latestPayment?.provider === "bank_transfer" &&
              "Sau khi chúng tôi xác nhận đã nhận được tiền, trang này sẽ tự động cập nhật."}
            {isPending && latestPayment?.provider !== "bank_transfer" &&
              "Vui lòng đợi trong giây lát, trang sẽ tự động cập nhật khi có kết quả."}
          </p>
        </div>

        <div className="border-t border-gray-100 pt-4 space-y-2 text-sm mb-4">
          <div className="flex justify-between">
            <span className="text-gray-500">Mã đơn hàng</span>
            <span className="font-mono">{order.id.slice(0, 8)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Khách hàng</span>
            <span>{order.customer_name}</span>
          </div>
          {latestPayment && (
            <div className="flex justify-between">
              <span className="text-gray-500">Hình thức</span>
              <span className="flex items-center gap-1">
                {latestPayment.provider === "bank_transfer" && <Landmark size={14} />}
                {PROVIDER_LABEL[latestPayment.provider] ?? latestPayment.provider}
              </span>
            </div>
          )}
          <div className="flex justify-between font-semibold pt-2 border-t border-gray-100">
            <span>Tổng cộng</span>
            <span>{Number(order.total_amount).toLocaleString("vi-VN")}đ</span>
          </div>
        </div>

        {items.length > 0 && (
          <div className="border-t border-gray-100 pt-4 space-y-1.5 mb-6 text-sm">
            {items.map((it: any) => (
              <div key={it.id} className="flex justify-between text-gray-600">
                <span>
                  {(it.products?.name ?? "Sản phẩm")} × {it.quantity}
                </span>
                <span>{(it.unit_price * it.quantity).toLocaleString("vi-VN")}đ</span>
              </div>
            ))}
          </div>
        )}

        {site && (
          <Link
            href={`/site/${site.slug}`}
            className="block w-full text-center py-2.5 rounded-lg text-sm font-semibold text-white"
            style={{ backgroundColor: color }}
          >
            Quay lại {site.brand_name}
          </Link>
        )}
      </div>
    </div>
  );
}
