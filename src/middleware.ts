import { NextRequest, NextResponse } from "next/server";

// Domain gốc của nền tảng (KHÔNG có "www."). Đổi qua biến môi trường khi deploy
// production, đừng sửa trực tiếp trong code — xem NEXT_PUBLIC_ROOT_DOMAIN trong .env.local.
const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "mysite.vn";

// Các host được xem là "domain gốc" của nền tảng (app chính: /create, /admin, /order-status...),
// KHÔNG phải subdomain của khách hàng.
const ROOT_HOSTS = new Set([
  ROOT_DOMAIN,
  `www.${ROOT_DOMAIN}`,
  "localhost:3000",
  "localhost",
  "127.0.0.1:3000",
]);

/**
 * Trả về slug của khách hàng nếu host là subdomain (vd: "aloha-cafe.mysite.vn" -> "aloha-cafe"),
 * hoặc null nếu đây là domain gốc / preview / host không xác định được.
 */
function extractSlugFromHost(host: string): string | null {
  if (!host) return null;
  if (ROOT_HOSTS.has(host)) return null;

  const hostname = host.split(":")[0]; // bỏ port, vd "aloha-cafe.localhost:3000" -> "aloha-cafe.localhost"

  // Deploy preview trên Vercel (*.vercel.app) — không có subdomain khách hàng thật ở đây.
  if (hostname.endsWith(".vercel.app")) return null;

  // Môi trường dev: slug.localhost:3000
  if (hostname.endsWith(".localhost")) {
    const slug = hostname.slice(0, -".localhost".length);
    return slug || null;
  }

  // Production: slug.mysite.vn (loại "www" vì đã có trong ROOT_HOSTS)
  const suffix = `.${ROOT_DOMAIN}`;
  if (hostname.endsWith(suffix)) {
    const slug = hostname.slice(0, -suffix.length);
    return slug || null;
  }

  // Custom domain riêng của khách (chưa hỗ trợ ở bước này) hoặc host lạ -> coi như domain gốc.
  return null;
}

export function middleware(req: NextRequest) {
  const host = req.headers.get("host") || "";
  const slug = extractSlugFromHost(host);

  // Không phải subdomain khách hàng -> chạy app chính bình thường (/create, /admin, /site/[slug]...).
  if (!slug) return NextResponse.next();

  const { pathname } = req.nextUrl;

  // Chỉ rewrite trang gốc "/" của subdomain sang trang site theo slug.
  // Các route có sẵn khác (vd /order-status/[id], /api/payments/...) vẫn hoạt động
  // bình thường trên subdomain vì Next.js match trực tiếp theo path, không cần biết
  // đang ở subdomain nào — ví dụ link thanh toán redirect về order-status vẫn đúng.
  if (pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = `/site/${slug}`;
    return NextResponse.rewrite(url);
  }

  // Chặn truy cập vào các trang quản trị nội bộ (/create, /admin) từ subdomain khách hàng —
  // các trang này chỉ nên truy cập qua domain gốc.
  if (pathname.startsWith("/create") || pathname.startsWith("/admin")) {
    const url = req.nextUrl.clone();
    url.pathname = `/site/${slug}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Chạy middleware cho mọi request, TRỪ:
     * - _next/static, _next/image (asset nội bộ Next.js)
     * - favicon.ico và các file tĩnh có phần mở rộng (.png, .svg, .css, ...)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
