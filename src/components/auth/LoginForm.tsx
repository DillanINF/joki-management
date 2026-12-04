"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import {
  requestPasswordResetAction,
  signInAction,
} from "@/actions/auth";
import { useToast } from "@/components/ui/ToastProvider";
import { forgotPasswordSchema, loginSchema } from "@/lib/validators";

interface LoginFormProps {
  isConfigured: boolean;
}

export function LoginForm({ isConfigured }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetSentMsg, setResetSentMsg] = useState<string | null>(null);

  const urlError = searchParams.get("error");
  const setupRequired = searchParams.get("setup") === "required" || !isConfigured;
  const redirectTo = searchParams.get("redirectTo") || "/";

  const urlErrorMessage =
    urlError === "unauthorized_owner"
      ? "Akun tersebut tidak memiliki izin sebagai pemilik JOKI MANAGEMENT."
      : urlError === "auth_callback_failed"
        ? "Tautan autentikasi tidak valid atau telah kedaluwarsa."
        : null;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Periksa input login.");
      return;
    }

    setLoading(true);
    try {
      const result = await signInAction(parsed.data);
      if (!result.success) {
        setErrorMsg(result.error);
        return;
      }
      toast.success("Login berhasil", "Selamat datang kembali di JOKI MANAGEMENT.");
      const safeTarget = redirectTo.startsWith("/") ? redirectTo : "/";
      router.replace(safeTarget);
      router.refresh();
    } catch {
      setErrorMsg("Terjadi gangguan koneksi saat login. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setResetSentMsg(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Email tidak valid.");
      return;
    }

    setLoading(true);
    try {
      const result = await requestPasswordResetAction(parsed.data);
      if (!result.success) {
        setErrorMsg(result.error);
        return;
      }
      setResetSentMsg(
        result.message ??
          "Email reset password telah dikirim. Periksa kotak masuk atau folder spam."
      );
      toast.success("Email reset terkirim");
    } catch {
      setErrorMsg("Gagal mengirim permintaan reset password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[420px]">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#172B4D] text-white shadow-sm">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path
              d="M4 7.5C4 5.84315 5.34315 4.5 7 4.5H17C18.6569 4.5 20 5.84315 20 7.5V16.5C20 18.1569 18.6569 19.5 17 19.5H7C5.34315 19.5 4 18.1569 4 16.5V7.5Z"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M8 13.5L10.75 16L16 9.5"
              stroke="#34D399"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-[#172B4D]">
          JOKI MANAGEMENT
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Personal Business &amp; Revenue Management
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_4px_20px_rgba(23,43,77,0.05)]">
        {setupRequired ? (
          <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <p className="font-semibold">Konfigurasi Supabase Diperlukan</p>
            <p className="mt-1 leading-relaxed text-amber-800">
              Tambahkan <code className="font-mono font-semibold">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
              <code className="font-mono font-semibold">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> ke file{" "}
              <code className="font-mono">.env.local</code> lalu jalankan migrasi SQL di Supabase sebelum login.
            </p>
          </div>
        ) : null}

        {urlErrorMessage ? (
          <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{urlErrorMessage}</span>
          </div>
        ) : null}

        {errorMsg ? (
          <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        {resetSentMsg ? (
          <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#16845B]/25 bg-[#EAF5EF] p-3 text-xs text-[#16845B]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{resetSentMsg}</span>
          </div>
        ) : null}

        {mode === "login" ? (
          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            <div>
              <h2 className="text-base font-semibold text-[#172B4D]">
                Masuk ke Dashboard Pemilik
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Gunakan akun Supabase Auth yang telah terdaftar.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-[#172B4D]"
              >
                Email Pemilik
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pemilik@domain.com"
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-sm text-[#172B4D] placeholder:text-slate-400 focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-[#172B4D]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setErrorMsg(null);
                    setResetSentMsg(null);
                  }}
                  className="text-xs font-medium text-[#16845B] hover:underline"
                >
                  Lupa password?
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-10 text-sm text-[#172B4D] placeholder:text-slate-400 focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan password"
                      : "Tampilkan password"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isConfigured}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#172B4D] px-4 text-sm font-medium text-white hover:bg-[#10203b] disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {loading ? "Memverifikasi..." : "Masuk ke Dashboard"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleForgotPassword} className="space-y-4" noValidate>
            <div>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMsg(null);
                  setResetSentMsg(null);
                }}
                className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#172B4D]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali ke login
              </button>
              <h2 className="text-base font-semibold text-[#172B4D]">
                Reset Password
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Masukkan email pemilik untuk menerima tautan pemulihan password.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-email"
                className="block text-xs font-medium text-[#172B4D]"
              >
                Email Pemilik
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pemilik@domain.com"
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-sm text-[#172B4D] placeholder:text-slate-400 focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isConfigured}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#16845B] px-4 text-sm font-medium text-white hover:bg-[#126e4b] disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {loading ? "Mengirim..." : "Kirim Tautan Reset"}
            </button>
          </form>
        )}

        <div className="mt-5 flex items-center justify-center gap-1.5 border-t border-[#E5E7EB] pt-4 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-[#16845B]" />
          <span>Akses privat khusus pemilik · Dilindungi Supabase Auth &amp; RLS</span>
        </div>
      </div>
    </div>
  );
}
