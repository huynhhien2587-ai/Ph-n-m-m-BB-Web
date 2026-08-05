"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

// Poll trạng thái đơn hàng mỗi 4s. Dừng poll khi đơn đã "paid" hoặc "failed"
// (trạng thái cuối, không đổi nữa). Chủ yếu phục vụ:
//  - Chuyển khoản ngân hàng: không có redirect nào để biết khi nào admin xác nhận
//  - Các cổng khác: bắt kịp trường hợp IPN xử lý xong SAU khi trình duyệt đã quay lại
export default function StatusPoller({ orderId, currentStatus }: { orderId: string; currentStatus: string }) {
  const router = useRouter();
  const statusRef = useRef(currentStatus);
  statusRef.current = currentStatus;

  useEffect(() => {
    if (currentStatus === "paid" || currentStatus === "failed") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}/status`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (data.status && data.status !== statusRef.current) {
          router.refresh();
        }
      } catch {
        // lỗi mạng tạm thời — bỏ qua, thử lại ở lần poll tiếp theo
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [orderId, currentStatus, router]);

  return null;
}
