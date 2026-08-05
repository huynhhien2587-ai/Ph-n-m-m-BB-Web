import crypto from "crypto";
import type { CreatePaymentInput, VerifyResult } from "./types";

// ENV: MOMO_PARTNER_CODE, MOMO_ACCESS_KEY, MOMO_SECRET_KEY,
//      MOMO_ENDPOINT (vd: https://test-payment.momo.vn/v2/gateway/api/create),
//      MOMO_REDIRECT_URL, MOMO_IPN_URL
// Tham khảo doc mới nhất tại https://developers.momo.vn — field/endpoint có thể đổi theo thời gian.

function sign(rawSignature: string, secretKey: string) {
  return crypto.createHmac("sha256", secretKey).update(rawSignature).digest("hex");
}

export async function createMomoPaymentUrl(input: CreatePaymentInput): Promise<string> {
  const partnerCode = process.env.MOMO_PARTNER_CODE!;
  const accessKey = process.env.MOMO_ACCESS_KEY!;
  const secretKey = process.env.MOMO_SECRET_KEY!;
  const endpoint = process.env.MOMO_ENDPOINT!;
  const redirectUrl = process.env.MOMO_REDIRECT_URL!;
  const ipnUrl = process.env.MOMO_IPN_URL!;

  const requestId = `${Date.now()}`;
  const orderId = `${input.orderId}-${Date.now()}`; // MoMo yêu cầu orderId duy nhất mỗi lần gọi, khác vnp_TxnRef
  const amount = String(Math.round(input.amount));
  const orderInfo = input.orderInfo;
  const extraData = Buffer.from(JSON.stringify({ realOrderId: input.orderId })).toString("base64");
  const requestType = "captureWallet";

  const rawSignature =
    `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}` +
    `&ipnUrl=${ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}` +
    `&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}` +
    `&requestId=${requestId}&requestType=${requestType}`;

  const signature = sign(rawSignature, secretKey);

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      partnerCode, accessKey, requestId, amount, orderId, orderInfo,
      redirectUrl, ipnUrl, extraData, requestType, signature, lang: "vi",
    }),
  });

  const data = await res.json();
  if (!data.payUrl) throw new Error(data.message || "MoMo không trả về payUrl");
  return data.payUrl as string;
}

// IPN của MoMo gửi JSON POST — verify chữ ký theo field order riêng của IPN (khác lúc tạo)
export function verifyMomoIpn(body: Record<string, any>): VerifyResult {
  return verifyMomoFields(body);
}

// Redirect trình duyệt (MOMO_REDIRECT_URL) gửi GET với cùng tập field như IPN,
// nhưng dưới dạng query string thay vì JSON body — dùng chung logic verify.
// LƯU Ý: chỉ dùng để hiển thị UI ngay lập tức, không dùng để chốt trạng thái đơn
// hàng (dùng IPN cho việc đó — xem ghi chú tương tự trong vnpay return route).
export function verifyMomoRedirect(query: Record<string, string>): VerifyResult {
  return verifyMomoFields(query);
}

function verifyMomoFields(body: Record<string, any>): VerifyResult {
  const secretKey = process.env.MOMO_SECRET_KEY!;
  const {
    accessKey = process.env.MOMO_ACCESS_KEY, amount, extraData, message,
    orderId, orderInfo, orderType, partnerCode, payType, requestId,
    responseTime, resultCode, transId, signature,
  } = body;

  const rawSignature =
    `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}` +
    `&message=${message}&orderId=${orderId}&orderInfo=${orderInfo}` +
    `&orderType=${orderType}&partnerCode=${partnerCode}&payType=${payType}` +
    `&requestId=${requestId}&responseTime=${responseTime}` +
    `&resultCode=${resultCode}&transId=${transId}`;

  const checkSum = sign(rawSignature, secretKey);
  const isValid = checkSum === signature;

  let realOrderId = orderId;
  try {
    realOrderId = JSON.parse(Buffer.from(extraData, "base64").toString()).realOrderId || orderId;
  } catch {}

  return {
    isValid,
    isSuccess: isValid && Number(resultCode) === 0,
    orderId: realOrderId,
    providerTxnId: String(transId),
    amount: Number(amount),
  };
}
