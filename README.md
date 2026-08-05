# Website Builder — Nền tảng tạo website tự động cho khách hàng

Stack: **Next.js (App Router) + Supabase (DB/Auth) + Vercel**

## Trạng thái các phần

| Phần | Nội dung | Trạng thái |
|---|---|---|
| 1 | Khởi tạo dự án, Supabase client, schema + RLS | ✅ Xong |
| 2 | Wizard nhập liệu (`/create`) — chọn thể loại, nội dung, màu, xuất bản | ✅ Xong |
| 3 | Render trang public theo slug (`/site/[slug]`) | ✅ Xong |
| 4 | (gộp vào Phần 3 — render theo category) | ✅ Xong |
| 5 | Giỏ hàng + đặt hàng (guest checkout) | ✅ Xong |
| 6 | Cổng thanh toán: VNPay, MoMo, ZaloPay, Chuyển khoản/VietQR + trang trạng thái đơn + xác nhận thủ công CK | ✅ Xong |
| 7 | Đa tên miền phụ (`slug.mysite.vn`) | ✅ Xong |

## Cấu trúc thư mục

```
website-builder/
├── 00-init-commands.sh          # lệnh khởi tạo dự án + deploy Vercel
├── .env.local.example           # mẫu biến môi trường Supabase
├── supabase/
│   ├── 01-schema-supabase.sql   # chạy trong Supabase SQL Editor
│   └── 02-payments-schema.sql   # bảng payments — chạy sau file 01
├── lib/
│   ├── slug.ts
│   └── supabase/
│       ├── client.ts            # dùng trong Client Components
│       └── server.ts            # dùng trong Server Components/Actions
├── middleware.ts                 # rewrite slug.mysite.vn -> /site/[slug] (Phần 7)
│                                 #   ⚠️ 00-init-commands.sh tạo project với --src-dir, nên khi copy
│                                 #   file này vào project thật, đặt ở src/middleware.ts (cùng cấp src/app),
│                                 #   không phải ở project root.
├── app/
│   ├── actions/
│   │   ├── sites.ts             # createSite / updateSite / publishSite
│   │   ├── orders.ts            # createOrder (checkout)
│   │   └── payments.ts          # initiatePayment(orderId, provider)
│   ├── create/
│   │   ├── page.tsx             # wizard — kiểm tra đăng nhập, nạp danh mục
│   │   └── WizardClient.tsx     # UI 4 bước
│   ├── order-status/[id]/
│   │   ├── page.tsx             # trang khách xem sau khi thanh toán (mọi cổng redirect về đây)
│   │   └── StatusPoller.tsx     # tự poll cập nhật khi IPN/xác nhận thủ công xử lý xong
│   ├── admin/orders/
│   │   ├── page.tsx             # chủ site xác nhận thủ công đơn "chuyển khoản ngân hàng"
│   │   └── ConfirmBankTransferButton.tsx
│   ├── site/[slug]/
│   │   └── page.tsx             # render website đã xuất bản, public
│   └── api/
│       ├── orders/[id]/status/route.ts  # poll nhẹ cho order-status
│       └── payments/
│           ├── vnpay/return/route.ts    # redirect UX sau khi thanh toán VNPay
│           ├── vnpay/ipn/route.ts       # xác nhận chính thức VNPay (server-to-server)
│           ├── momo/return/route.ts     # redirect UX sau khi thanh toán MoMo
│           ├── momo/ipn/route.ts        # xác nhận MoMo
│           ├── zalopay/return/route.ts  # redirect UX sau khi thanh toán ZaloPay (không có mac, chỉ UX)
│           └── zalopay/callback/route.ts # xác nhận ZaloPay (server-to-server, có mac)
├── lib/payments/
│   ├── types.ts
│   ├── vnpay.ts / momo.ts / zalopay.ts / bank-transfer.ts
│   └── mark-paid.ts             # helper cập nhật order.status = 'paid', dùng chung mọi cổng
│                                 #   — có đối chiếu số tiền cổng báo về với DB (chống lệch/giả mạo)
├── components/templates/
│   ├── SiteTemplates.tsx        # Business/Blog/Portfolio + renderSite()
│   ├── EcommerceTemplate.tsx    # template ecommerce (có giỏ hàng)
│   ├── CartContext.tsx          # state giỏ hàng toàn trang
│   ├── CartDrawer.tsx           # giỏ hàng -> form -> chọn cổng thanh toán -> QR/redirect
│   └── AddToCartButton.tsx
└── demo/
    └── website-builder-demo.jsx # bản demo độc lập (không cần backend) để xem trước ý tưởng
```

## Cách chạy nhanh nhất (không cần máy tính — deploy thẳng qua Vercel)

Project này đã đầy đủ `package.json`, `tsconfig.json`, `next.config.mjs`, Tailwind config —
build được ngay, không cần tự scaffold bằng `00-init-commands.sh` nữa (script đó vẫn giữ lại
để tham khảo/làm lại từ đầu nếu muốn).

1. Tạo repo mới trên GitHub (web hoặc app di động) → upload toàn bộ nội dung thư mục này lên.
2. Vào [vercel.com](https://vercel.com) → **Add New → Project** → import repo vừa tạo.
3. Trong bước cấu hình, thêm Environment Variables: `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_ROOT_DOMAIN`
   (+ các biến thanh toán trong `.env.payments.example` nếu đã có).
4. Bấm **Deploy** — Vercel build trên cloud, không cần npm/node ở máy bạn.
5. Tạo project Supabase, chạy lần lượt `supabase/01-schema-supabase.sql` rồi
   `supabase/02-payments-schema.sql` trong SQL Editor (trên web, làm được từ điện thoại).
6. Sau khi deploy xong, làm bước wildcard domain ở mục 9 bên dưới để subdomain hoạt động.

## Cấu hình Supabase Auth (bắt buộc để `/login` chạy đúng)

1. Trong Supabase Dashboard → **Authentication → Providers**, đảm bảo **Email** đang bật.
2. Tab mật khẩu (`/login`): mặc định Supabase bật "Confirm email" — sau khi đăng ký, user phải bấm
   link xác nhận trong email rồi mới đăng nhập được bằng mật khẩu. Muốn bỏ bước này khi test nhanh
   (KHÔNG khuyến khích ở production): **Authentication → Providers → Email** → tắt "Confirm email".
3. Tab OTP (`/login`): mặc định template email "Magic Link" của Supabase chỉ gửi **link**, không có
   mã 6 số để nhập. Để hiện mã, vào **Authentication → Email Templates → Magic Link**, thêm
   `{{ .Token }}` vào nội dung email (vd: `Mã đăng nhập của bạn: {{ .Token }}`). Sau đó `sendOtp` /
   `verifyOtp` trong `src/app/actions/auth.ts` sẽ hoạt động đúng như đã code.
4. Không cần thêm route `/auth/callback` — cả 2 luồng (mật khẩu + OTP) đều lấy session ngay trong
   server action, không đi qua redirect link kiểu magic-link.

## Việc cần làm trước khi chạy thật

1. Tạo project Supabase, chạy `supabase/01-schema-supabase.sql` trong SQL Editor.
2. Điền `.env.local` từ `.env.local.example` (hoặc điền trực tiếp trong Vercel Environment Variables).
3. Trang `/login` đã có sẵn (đăng nhập/đăng ký bằng mật khẩu + đăng nhập bằng OTP email) — xem mục
   "Cấu hình Supabase Auth" bên dưới, cần chỉnh 1 chỗ trong Dashboard để OTP gửi đúng mã 6 số.
4. (Bỏ qua nếu deploy qua Vercel ở trên) Nếu muốn chạy bằng `00-init-commands.sh` từ đầu, copy
   các file vào project Next.js mới tạo, giữ nguyên cấu trúc `src/` ở trên.
5. Điền thêm biến môi trường trong `.env.payments.example` (VNPay/MoMo/ZaloPay/VietQR) vào `.env.local`.
6. `qs`/`@types/qs` đã có sẵn trong `package.json`, không cần cài thêm.
7. Đăng ký merchant thật với từng cổng (VNPay/MoMo/ZaloPay) để lấy mã hợp tác — sandbox chỉ dùng để test. Khai báo IPN/callback URL production trong dashboard merchant của từng cổng.
8. Chuyển khoản ngân hàng chỉ tạo QR, KHÔNG tự xác nhận — vào `/admin/orders` (đã đăng nhập, chủ site) để xác nhận thủ công, hoặc tích hợp Casso.vn/SePay.vn để tự động (xem ghi chú trong `lib/payments/bank-transfer.ts`).
9. Phần 7 (subdomain theo từng khách) — code đã xong (`middleware.ts` rewrite `*.mysite.vn` → `/site/[slug]`). Còn 2 việc thủ công để chạy thật trên production:
   - Trong Vercel: **Project Settings → Domains** → thêm `mysite.vn` và `*.mysite.vn` (wildcard). Vercel sẽ yêu cầu 1 bản ghi DNS dạng `CNAME *.mysite.vn → cname.vercel-dns.com` (hoặc `A`/`ALIAS` tuỳ nhà cung cấp DNS) — khai báo ở nơi quản lý domain `mysite.vn`.
   - Đặt `NEXT_PUBLIC_ROOT_DOMAIN=mysite.vn` (domain thật của bạn) trong Environment Variables trên Vercel, khớp với domain đã wildcard ở trên.
   - Test local: chạy `npm run dev`, truy cập `http://<slug>.localhost:3000` (vd `http://aloha-cafe.localhost:3000`) — middleware nhận diện `*.localhost` nên không cần sửa `/etc/hosts`. Domain gốc (`/create`, `/admin`) vẫn dùng `http://localhost:3000` như cũ.
   - Lưu ý: `/create` và `/admin` bị middleware tự rewrite về trang site nếu lỡ truy cập từ subdomain khách hàng — 2 trang quản trị này chỉ nên dùng qua domain gốc.
10. Khai báo đúng 6 URL return/callback trong dashboard merchant của từng cổng (VNPay/MoMo có return riêng cho UX + IPN riêng để chốt đơn; ZaloPay có redirect riêng cho UX + callback riêng để chốt đơn — 2 URL này KHÔNG được dùng chung, xem ghi chú trong `lib/payments/zalopay.ts`).
