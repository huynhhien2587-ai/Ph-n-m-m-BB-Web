export type PaymentProvider = "vnpay" | "momo" | "zalopay" | "bank_transfer";

export type CreatePaymentInput = {
  orderId: string;
  amount: number;        // VND, số nguyên
  orderInfo: string;     // mô tả đơn hàng hiển thị trên cổng thanh toán
  ipAddr?: string;
};

// Kết quả trả về để redirect user hoặc hiển thị QR
export type CreatePaymentResult =
  | { type: "redirect"; url: string }
  | { type: "qr"; qrImageUrl: string; note: string };

export type VerifyResult = {
  isValid: boolean;       // chữ ký hợp lệ hay không
  isSuccess: boolean;     // giao dịch thành công hay không
  orderId: string;
  providerTxnId?: string;
  amount?: number;
};
