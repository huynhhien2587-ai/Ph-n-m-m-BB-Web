import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Dùng trong Server Components, Route Handlers, Server Actions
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
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // gọi từ Server Component (không set được cookie) — bỏ qua an toàn
          }
        },
      },
    }
  );
}

// Client "service_role" — bỏ qua RLS, CHỈ dùng ở server cho tác vụ admin
// (vd: kiểm tra slug trùng khi tạo site trước khi user có session)
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
