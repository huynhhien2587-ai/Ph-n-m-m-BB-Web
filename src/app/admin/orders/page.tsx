import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPendingBankTransferOrders } from "@/app/actions/orders";
import ConfirmBankTransferButton from "./ConfirmBankTransferButton";
import SignOutButton from "@/components/SignOutButton";

// Danh sách đơn "Chuyển khoản ngân hàng" đang chờ xác nhận thủ công.
// Đây là bước bắt buộc cho chuyển khoản (xem lib/payments/bank-transfer.ts) —
// không có webhook tự động nào từ ngân hàng cho merchant nhỏ, nên chủ site
// phải tự đối chiếu sao kê rồi bấm "Đã nhận tiền" tại đây.
export default async function AdminOrdersPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/orders");

  const orders = await getPendingBankTransferOrders();

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex justify-end mb-2">
        <SignOutButton />
      </div>
      <h1 className="text-xl font-bold mb-1">Đơn chờ xác nhận chuyển khoản</h1>
      <p className="text-sm text-gray-500 mb-6">
        Đối chiếu với sao kê ngân hàng của bạn (theo số tiền + nội dung chuyển khoản), rồi bấm &quot;Đã nhận tiền&quot; để
        đóng đơn hàng. Muốn tự động hoá bước này, xem ghi chú trong{" "}
        <code className="text-xs bg-gray-100 px-1 rounded">lib/payments/bank-transfer.ts</code>.
      </p>

      {orders.length === 0 && (
        <p className="text-sm text-gray-400 border border-dashed border-gray-200 rounded-xl p-8 text-center">
          Không có đơn chuyển khoản nào đang chờ xác nhận.
        </p>
      )}

      <div className="space-y-3">
        {orders.map((o) => (
          <div key={o.id} className="border border-gray-100 rounded-xl p-4 flex items-start justify-between gap-4">
            <div className="text-sm">
              <p className="font-semibold">
                {o.customer_name} <span className="text-gray-400 font-normal">— {o.site?.brand_name}</span>
              </p>
              <p className="text-gray-500 text-xs mt-0.5">
                {o.customer_phone} · {o.customer_email}
              </p>
              <p className="text-gray-500 text-xs mt-0.5">
                Mã đơn <span className="font-mono">{o.id.slice(0, 8)}</span> · Nội dung CK gợi ý:{" "}
                <span className="font-mono">DH {o.id.slice(0, 8)}</span>
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {new Date(o.created_at).toLocaleString("vi-VN")}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0">
              <p className="font-bold text-sm">{Number(o.total_amount).toLocaleString("vi-VN")}đ</p>
              <ConfirmBankTransferButton orderId={o.id} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
