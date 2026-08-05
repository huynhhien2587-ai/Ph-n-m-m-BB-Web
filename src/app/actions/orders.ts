"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";

export type CheckoutInput = {
  siteId: string;
  items: { productId: string; qty: number }[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
};

export async function createOrder(input: CheckoutInput) {
  if (input.items.length === 0) throw new Error("Giỏ hàng trống");

  // Dùng admin client vì khách mua hàng thường CHƯA đăng nhập (guest checkout).
  // Bù lại: validate site_id + lấy giá thật từ DB, không tin số liệu từ client.
  const supabase = createAdminClient();

  const productIds = input.items.map((i) => i.productId);
  const { data: products, error: productErr } = await supabase
    .from("products")
    .select("id, price, site_id, stock")
    .in("id", productIds)
    .eq("site_id", input.siteId);

  if (productErr) throw productErr;
  if (!products || products.length !== productIds.length) {
    throw new Error("Một số sản phẩm không hợp lệ");
  }

  const totalAmount = input.items.reduce((sum, i) => {
    const p = products.find((p) => p.id === i.productId)!;
    return sum + p.price * i.qty;
  }, 0);

  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .insert({
      site_id: input.siteId,
      customer_name: input.customerName,
      customer_email: input.customerEmail,
      customer_phone: input.customerPhone,
      total_amount: totalAmount,
      status: "pending",
    })
    .select()
    .single();

  if (orderErr) throw orderErr;

  const orderItems = input.items.map((i) => ({
    order_id: order.id,
    product_id: i.productId,
    quantity: i.qty,
    unit_price: products.find((p) => p.id === i.productId)!.price,
  }));

  const { error: itemsErr } = await supabase.from("order_items").insert(orderItems);
  if (itemsErr) throw itemsErr;

  // Đơn được tạo ở trạng thái 'pending'. Việc chuyển sang 'paid' do
  // initiatePayment()/markOrderPaid() xử lý sau khi cổng thanh toán xác nhận
  // (xem app/actions/payments.ts và lib/payments/mark-paid.ts).

  return order;
}

export type PendingBankTransferOrder = {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  total_amount: number;
  created_at: string;
  site: { id: string; brand_name: string; slug: string } | undefined;
};

// Danh sách đơn "chuyển khoản ngân hàng" đang chờ xác nhận thủ công, chỉ trong
// phạm vi các site thuộc về user hiện tại đăng nhập.
export async function getPendingBankTransferOrders(): Promise<PendingBankTransferOrder[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Chưa đăng nhập");

  // RLS ("owner full access on sites") tự giới hạn kết quả về đúng site của user này.
  const { data: sites } = await supabase.from("sites").select("id, brand_name, slug").eq("user_id", user.id);
  const siteIds = (sites ?? []).map((s) => s.id);
  if (siteIds.length === 0) return [];

  // Đơn hàng chưa có policy RLS cho chủ site (xem ghi chú trong 02-payments-schema.sql),
  // nên dùng admin client ở đây — quyền truy cập đã được chốt bằng danh sách siteIds
  // lấy được ở bước trên (chỉ site của chính user).
  const admin = createAdminClient();
  const { data: orders } = await admin
    .from("orders")
    .select("id, site_id, customer_name, customer_email, customer_phone, total_amount, created_at, payments!inner(provider, status)")
    .in("site_id", siteIds)
    .eq("status", "pending")
    .eq("payments.provider", "bank_transfer")
    .eq("payments.status", "initiated")
    .order("created_at", { ascending: false });

  return (orders ?? []).map((o: any) => ({
    id: o.id,
    customer_name: o.customer_name,
    customer_email: o.customer_email,
    customer_phone: o.customer_phone,
    total_amount: o.total_amount,
    created_at: o.created_at,
    site: sites!.find((s) => s.id === o.site_id),
  }));
}
