// Dùng dịch vụ công khai của VietQR.io để render QR động — không cần API key
// cho việc TẠO ảnh QR. Xác nhận đã nhận tiền KHÔNG tự động qua cách này.
//
// ENV: BANK_BIN (mã ngân hàng theo chuẩn Napas, vd Vietcombank=970436, MB=970422),
//      BANK_ACCOUNT_NO, BANK_ACCOUNT_NAME

import type { CreatePaymentInput, CreatePaymentResult } from "./types";

export function createBankTransferQr(input: CreatePaymentInput): CreatePaymentResult {
  const bin = process.env.BANK_BIN!;
  const accountNo = process.env.BANK_ACCOUNT_NO!;
  const accountName = encodeURIComponent(process.env.BANK_ACCOUNT_NAME!);
  const amount = Math.round(input.amount);
  const addInfo = encodeURIComponent(`DH ${input.orderId.slice(0, 8)}`); // nội dung CK ngắn để dễ đối soát thủ công

  const qrImageUrl =
    `https://img.vietqr.io/image/${bin}-${accountNo}-compact2.png` +
    `?amount=${amount}&addInfo=${addInfo}&accountName=${accountName}`;

  return {
    type: "qr",
    qrImageUrl,
    note: `Khách quét mã và chuyển khoản đúng số tiền + nội dung "DH ${input.orderId.slice(0, 8)}". ` +
      `Đơn hàng sẽ được xác nhận thủ công (hoặc tự động nếu tích hợp thêm dịch vụ đối soát như Casso/SePay).`,
  };
}

// GHI CHÚ QUAN TRỌNG:
// Chuyển khoản ngân hàng thuần không có webhook chính thức từ ngân hàng cho
// merchant nhỏ. 2 lựa chọn thực tế:
//  1) Xác nhận thủ công: chủ site vào /admin/orders, đối chiếu sao kê, bấm
//     "Đã nhận tiền" -> gọi confirmBankTransferPaid() (xem app/actions/payments.ts)
//  2) Tự động: đăng ký dịch vụ đối soát bên thứ 3 (Casso.vn, SePay.vn) — họ đọc
//     SMS/sao kê ngân hàng và gọi webhook về hệ thống của bạn khi có giao dịch khớp.
