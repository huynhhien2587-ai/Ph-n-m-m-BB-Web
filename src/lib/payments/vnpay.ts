import crypto from "crypto";
import qs from "qs";
import type { CreatePaymentInput, VerifyResult } from "./types";

// Cần cài: npm install qs @types/qs
// ENV: VNPAY_TMN_CODE, VNPAY_HASH_SECRET, VNPAY_URL, VNPAY_RETURN_URL
//   sandbox VNPAY_URL: https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
//   production: https://vnpayment.vn/paymentv2/vpcpay.html

function sortObject(obj: Record<string, string>) {
  const sorted: Record<string, string> = {};
  const keys = Object.keys(obj).sort();
  for (const key of keys) {
    sorted[key] = obj[key];
  }
  return sorted;
}

function formatDate(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export function createVnpayPaymentUrl(input: CreatePaymentInput): string {
  const tmnCode = process.env.VNPAY_TMN_CODE!;
  const secretKey = process.env.VNPAY_HASH_SECRET!;
  const vnpUrl = process.env.VNPAY_URL!;
  const returnUrl = process.env.VNPAY_RETURN_URL!;

  let vnp_Params: Record<string, string> = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: tmnCode,
    vnp_Locale: "vn",
    vnp_CurrCode: "VND",
    vnp_TxnRef: input.orderId,
    vnp_OrderInfo: input.orderInfo,
    vnp_OrderType: "other",
    vnp_Amount: String(Math.round(input.amount) * 100), // VNPay yêu cầu nhân 100 (không có phần thập phân)
    vnp_ReturnUrl: returnUrl,
    vnp_IpAddr: input.ipAddr || "127.0.0.1",
    vnp_CreateDate: formatDate(new Date()),
  };

  vnp_Params = sortObject(vnp_Params);
  const signData = qs.stringify(vnp_Params, { encode: false });
  const hmac = crypto.createHmac("sha512", secretKey);
  const signed = hmac.update(Buffer.from(signData, "utf-8")).digest("hex");

  const finalParams = { ...vnp_Params, vnp_SecureHash: signed };
  return vnpUrl + "?" + qs.stringify(finalParams, { encode: false });
}

// Dùng chung cho cả verify Return URL (redirect trình duyệt) và IPN (server-to-server)
export function verifyVnpaySignature(query: Record<string, string>): VerifyResult {
  const secureHash = query.vnp_SecureHash;
  const params = { ...query };
  delete params.vnp_SecureHash;
  delete params.vnp_SecureHashType;

  const sorted = sortObject(params);
  const signData = qs.stringify(sorted, { encode: false });
  const hmac = crypto.createHmac("sha512", process.env.VNPAY_HASH_SECRET!);
  const checkSum = hmac.update(Buffer.from(signData, "utf-8")).digest("hex");

  const isValid = checkSum === secureHash;
  const isSuccess = isValid && query.vnp_ResponseCode === "00";

  return {
    isValid,
    isSuccess,
    orderId: query.vnp_TxnRef,
    providerTxnId: query.vnp_TransactionNo,
    amount: query.vnp_Amount ? Number(query.vnp_Amount) / 100 : undefined,
  };
}
