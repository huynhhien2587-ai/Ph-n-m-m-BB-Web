"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mail, KeyRound, Loader2 } from "lucide-react";
import {
  signInWithPassword,
  signUpWithPassword,
  sendOtp,
  verifyOtp,
} from "@/app/actions/auth";

type Mode = "password" | "otp";
type PasswordAction = "signin" | "signup";

export default function LoginClient({ next }: { next: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mode, setMode] = useState<Mode>("password");

  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // --- form đăng nhập / đăng ký bằng mật khẩu ---
  const [passwordAction, setPasswordAction] = useState<PasswordAction>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // --- form OTP ---
  const [otpEmail, setOtpEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  function goNext() {
    router.push(next);
    router.refresh(); // bắt buộc: để layout/server component đọc lại session vừa tạo
  }

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    startTransition(async () => {
      const result =
        passwordAction === "signin"
          ? await signInWithPassword(email, password)
          : await signUpWithPassword(email, password);

      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.needsEmailConfirm) {
        setInfo("Đã gửi email xác nhận. Kiểm tra hộp thư, bấm link xác nhận rồi quay lại đăng nhập.");
        setPasswordAction("signin");
        return;
      }
      goNext();
    });
  }

  function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    startTransition(async () => {
      const result = await sendOtp(otpEmail);
      if (result.error) {
        setError(result.error);
        return;
      }
      setOtpSent(true);
      setInfo("Đã gửi mã 6 số tới email. Kiểm tra hộp thư (kể cả mục spam).");
    });
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await verifyOtp(otpEmail, otpCode);
      if (result.error) {
        setError(result.error);
        return;
      }
      goNext();
    });
  }

  function switchMode(m: Mode) {
    setMode(m);
    setError(null);
    setInfo(null);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h1 className="text-xl font-bold text-center mb-1">Đăng nhập</h1>
        <p className="text-sm text-gray-500 text-center mb-6">Vào để tạo và quản lý website của bạn</p>

        {/* tab chọn cách đăng nhập */}
        <div className="flex bg-gray-100 rounded-lg p-1 mb-5 text-sm font-medium">
          <button
            type="button"
            onClick={() => switchMode("password")}
            className={`flex-1 py-1.5 rounded-md transition-colors ${
              mode === "password" ? "bg-white shadow-sm text-gray-900" : "text-gray-500"
            }`}
          >
            Mật khẩu
          </button>
          <button
            type="button"
            onClick={() => switchMode("otp")}
            className={`flex-1 py-1.5 rounded-md transition-colors ${
              mode === "otp" ? "bg-white shadow-sm text-gray-900" : "text-gray-500"
            }`}
          >
            Mã OTP qua email
          </button>
        </div>

        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
        {info && (
          <div className="mb-4 text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-3 py-2">
            {info}
          </div>
        )}

        {mode === "password" ? (
          <form onSubmit={handlePasswordSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@email.com"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Mật khẩu</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full py-2.5 rounded-lg text-sm font-semibold text-white bg-indigo-600 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {passwordAction === "signin" ? "Đăng nhập" : "Tạo tài khoản"}
            </button>

            <p className="text-xs text-center text-gray-500">
              {passwordAction === "signin" ? (
                <>
                  Chưa có tài khoản?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordAction("signup");
                      setError(null);
                      setInfo(null);
                    }}
                    className="text-indigo-600 font-medium underline"
                  >
                    Đăng ký
                  </button>
                </>
              ) : (
                <>
                  Đã có tài khoản?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordAction("signin");
                      setError(null);
                      setInfo(null);
                    }}
                    className="text-indigo-600 font-medium underline"
                  >
                    Đăng nhập
                  </button>
                </>
              )}
            </p>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={otpEmail}
                  onChange={(e) => setOtpEmail(e.target.value)}
                  placeholder="ban@email.com"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="w-full py-2.5 rounded-lg text-sm font-semibold text-white bg-indigo-600 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Gửi mã OTP
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">
                Mã 6 số đã gửi tới {otpEmail}
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="w-full text-center tracking-[0.5em] text-lg font-mono px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={isPending || otpCode.length !== 6}
              className="w-full py-2.5 rounded-lg text-sm font-semibold text-white bg-indigo-600 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Xác nhận
            </button>
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtpCode("");
                setInfo(null);
              }}
              className="w-full text-xs text-gray-500 underline"
            >
              Đổi email khác
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
