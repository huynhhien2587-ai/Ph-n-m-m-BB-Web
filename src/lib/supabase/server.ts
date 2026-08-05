import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Interface định nghĩa cấu trúc của cookie cần set
 * Tương thích với Supabase SSR cookie handler
 */
interface CookieToSet {
  name: string;
  value: string;
  options?: {
    path?: string;
    domain?: string;
    maxAge?: number;
    expires?: Date;
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: boolean | 'lax' | 'strict' | 'none';
  };
}

/**
 * Tạo Supabase client cho Server Components, Route Handlers, Server Actions
 * - Tự động quản lý authentication cookies
 * - Sử dụng RLS (Row Level Security) của Supabase
 * - An toàn khi gọi từ Server Components (try-catch bắt lỗi cookie set)
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        /**
         * Set multiple cookies at once
         * Wrap trong try-catch vì Server Components không thể set cookies
         * (chỉ Server Actions và Route Handlers được phép)
         */
        setAll(cookiesToSet: CookieToSet[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Gọi từ Server Component (không set được cookie) — bỏ qua an toàn
            // Chỉ Server Actions hoặc Route Handlers mới có thể set cookies
          }
        },
      },
    }
  );
}

/**
 * Tạo Supabase admin client với service_role key
 * ⚠️ CẢNH BÁO: Bypass RLS (Row Level Security)
 * CHỈ dùng ở server cho tác vụ admin
 * 
 * Ví dụ sử dụng:
 * - Kiểm tra slug trùng khi tạo site (trước khi user có session)
 * - Lấy dữ liệu của admin mà không cần qua RLS
 * - Các tác vụ batch processing bên server
 * 
 * KHÔNG sử dụng admin client cho các tác vụ user thường
 */
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
