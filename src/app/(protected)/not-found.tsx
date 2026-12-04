import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";

export default function ProtectedNotFound() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 text-center shadow-xs space-y-4">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
          <FileQuestion className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#172B4D]">
            Data Tidak Ditemukan
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Halaman atau data yang Anda cari tidak tersedia atau telah dihapus.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#172B4D] px-4 text-xs font-medium text-white hover:bg-[#10203b]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}
