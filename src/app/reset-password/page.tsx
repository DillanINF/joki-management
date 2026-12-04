"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from "lucide-react";
import { updatePasswordAction } from "@/actions/auth";
import { useToast } from "@/components/ui/ToastProvider";
import { updatePasswordSchema } from "@/lib/validators";

export default function ResetPasswordPage() {
  const router = useRouter();
  const toast = useToast();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = updatePasswordSchema.safeParse({
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Password tidak valid.");
      return;
    }

    setLoading(true);
    try {
      const result = await updatePasswordAction(parsed.data);
      if (!result.success) {
        setErrorMsg(result.error);
        return;
      }
      setDone(true);
      toast.success("Password diperbarui", "Silakan lanjut ke dashboard.");
      setTimeout(() => {
        router.replace("/");
        router.refresh();
      }, 1200);
    } catch {
      setErrorMsg("Gagal memperbarui password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F7F8FA] px-4 py-10">
      <div className="w-full max-w-[420px] rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_4px_20px_rgba(23,43,77,0.05)]">
        <h1 className="text-base font-semibold text-[#172B4D]">
          Buat Password Baru
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Masukkan password baru minimal 8 karakter untuk akun pemilik.
        </p>

        {errorMsg ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        {done ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#16845B]/25 bg-[#EAF5EF] p-3 text-xs text-[#16845B]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Password berhasil diubah. Mengalihkan ke dashboard...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="new-password"
                className="block text-xs font-medium text-[#172B4D]"
              >
                Password Baru
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-10 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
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

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-password"
                className="block text-xs font-medium text-[#172B4D]"
              >
                Konfirmasi Password Baru
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#172B4D] px-4 text-sm font-medium text-white hover:bg-[#10203b] disabled:opacity-60 transition-colors"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Simpan Password Baru
            </button>
          </form>
        )}

        <div className="mt-4 text-center">
          <Link
            href="/login"
            className="text-xs font-medium text-slate-500 hover:text-[#172B4D]"
          >
            Kembali ke halaman login
          </Link>
        </div>
      </div>
    </main>
  );
}
