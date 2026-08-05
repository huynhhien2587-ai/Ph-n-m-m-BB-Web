import crypto from "crypto";
import type { CreatePaymentInput, VerifyResult } from "./types";

// ENV: ZALOPAY_APP_ID, ZALOPAY_KEY1, ZALOPAY_KEY2, ZALOPAY_ENDPOINT,
//      ZALOPAY_CALLBACK_URL (server-to-server, POST, khai báo trong dashboard merchant),
//      ZALOPAY_REDIRECT_URL (trình duyệt của khách quay lại sau khi thanh toán, GET)
// Endpoint sandbox: https://sb-openapi.zalopay.vn/v2/create
// Doc: https://docs.zalopay.vn
//
// LƯU Ý: 2 URL này KHÁC NHAU và không thể dùng chung — callback_url được
// ZaloPay khai báo cố định trong dashboard merchant (server gọi POST kèm mac
// để xác nhận giao dịch), còn embed_data.redirecturl chỉ điều hướng trình
// duyệt khách (GET, không có mac, không dùng để chốt đơn hàng).

function hmacSha256(data: string, key: string) {
  return crypto.createHmac("sha256", key).update(data).digest("hex");
}

export async function createZaloPayOrder(input: CreatePaymentInput): Promise<string> {
  const app_id = Number(process.env.ZALOPAY_APP_ID);
  const key1 = process.env.ZALOPAY_KEY1!;
  const endpoint = process.env.ZALOPAY_ENDPOINT!;
  const callback_url = process.env.ZALOPAY_CALLBACK_URL!;
  const redirect_url = process.env.ZALOPAY_REDIRECT_URL!;

  const now = new Date();
  const yymmdd = now.toISOString().slice(2, 10).replace(/-/g, "");
  const app_trans_id = `${yymmdd}_${input.orderId}`;
  const app_time = Date.now();
  const embed_data = JSON.stringify({ redirecturl: redirect_url });
  const item = JSON.stringify([]);
  const amount = Math.round(input.amount);

  const data =
    `${app_id}|${app_trans_id}|user_${input.orderId}|${amount}|${app_time}|${embed_data}|${item}`;
  const mac = hmacSha256(data, key1);

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      app_id, app_trans_id, app_user: `user_${input.orderId}`, app_time,
      amount, item, embed_data, description: input.orderInfo,
      callback_url, mac,
    }),
  });

  const result = await res.json();
  if (!result.order_url) throw new Error(result.return_message || "ZaloPay không trả về order_url");
  return result.order_url as string;
}

// Callback server-to-server: body { data: string(JSON), mac: string }
export function verifyZaloPayCallback(body: { data: string; mac: string }): VerifyResult {
  const key2 = process.env.ZALOPAY_KEY2!;
  const computedMac = hmacSha256(body.data, key2);
  const isValid = computedMac === body.mac;

  let parsed: any = {};
  try { parsed = JSON.parse(body.data); } catch {}

  // app_trans_id có dạng yymmdd_<orderId> — tách lại orderId gốc
  const orderId = String(parsed.app_trans_id || "").split("_").slice(1).join("_");

  return {
    isValid,
    isSuccess: isValid, // ZaloPay chỉ gọi callback khi giao dịch thành công
    orderId,
    providerTxnId: String(parsed.zp_trans_id),
    amount: parsed.amount,
  };
}
