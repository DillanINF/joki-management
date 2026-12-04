"use client";

import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

export default function ProtectedError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 text-center shadow-xs space-y-4">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
          <AlertCircle className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#172B4D]">
            Gagal Memuat Data
          </h2>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed">
            {error.message ||
              "Terjadi gangguan saat mengambil data dari Supabase."}
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#172B4D] px-4 text-xs font-medium text-white hover:bg-[#10203b]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Coba Muat Ulang
        </button>
      </div>
    </div>
  );
}
