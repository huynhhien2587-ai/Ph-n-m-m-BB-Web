import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LoginClient from "./LoginClient";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Đã đăng nhập rồi thì khỏi hiện form login nữa
  if (user) redirect(next || "/create");

  return <LoginClient next={next || "/create"} />;
}
