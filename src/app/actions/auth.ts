"use server";

import { createClient } from "@/lib/supabase/server";

type AuthResult = { error: string | null; needsEmailConfirm?: boolean };

// Đăng nhập bằng email + mật khẩu
export async function signInWithPassword(email: string, password: string): Promise<AuthResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  return { error: null };
}

// Đăng ký bằng email + mật khẩu. Nếu project Supabase đang bật "Confirm email"
// (mặc định), user sẽ CHƯA có session ngay — cần bấm link xác nhận trong email trước.
export async function signUpWithPassword(email: string, password: string): Promise<AuthResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { error: error.message };
  if (!data.session) return { error: null, needsEmailConfirm: true };
  return { error: null };
}

// Bước 1 của đăng nhập OTP: gửi mã 6 số qua email (tự tạo user nếu email chưa tồn tại)
export async function sendOtp(email: string): Promise<AuthResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) return { error: error.message };
  return { error: null };
}

// Bước 2 của đăng nhập OTP: xác nhận mã 6 số user nhập -> tạo session
export async function verifyOtp(email: string, token: string): Promise<AuthResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { error: error.message };
  return { error: null };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}
