"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  ArrowRight,
  BookOpen,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  createSubjectAction,
  deleteSubjectAction,
  toggleArchiveSubjectAction,
  updateSubjectAction,
} from "@/actions/subjects";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import { formatIDR, formatNumber } from "@/lib/format";
import { subjectSchema } from "@/lib/validators";
import type { SubjectWithStats } from "@/types/database";

interface SubjectsClientProps {
  subjects: SubjectWithStats[];
}

export function SubjectsClient({ subjects }: SubjectsClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  // Add/Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] =
    useState<SubjectWithStats | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete / Archive confirmation
  const [deletingSubject, setDeletingSubject] =
    useState<SubjectWithStats | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects.filter((s) => {
      if (!showArchived && s.is_archived) return false;
      if (!q) return true;
      return (
        s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
      );
    });
  }, [subjects, search, showArchived]);

  const archivedCount = useMemo(
    () => subjects.filter((s) => s.is_archived).length,
    [subjects]
  );

  function openAddModal() {
    setEditingSubject(null);
    setCode("");
    setName("");
    setFormError(null);
    setFormOpen(true);
  }

  function openEditModal(subject: SubjectWithStats) {
    setEditingSubject(subject);
    setCode(subject.code);
    setName(subject.name);
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = subjectSchema.safeParse({ code, name });
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Data mata kuliah tidak valid."
      );
      return;
    }

    setFormLoading(true);
    try {
      const res = editingSubject
        ? await updateSubjectAction(editingSubject.id, parsed.data)
        : await createSubjectAction(parsed.data);

      if (!res.success) {
        setFormError(res.error);
        return;
      }

      toast.success(
        editingSubject ? "Mata kuliah diperbarui" : "Mata kuliah ditambahkan",
        `${res.data.code} — ${res.data.name}`
      );
      setFormOpen(false);
      router.refresh();
    } catch {
      setFormError("Terjadi kesalahan saat menyimpan mata kuliah.");
    } finally {
      setFormLoading(false);
    }
  }

  async function handleToggleArchive(subject: SubjectWithStats) {
    const res = await toggleArchiveSubjectAction(
      subject.id,
      !subject.is_archived
    );
    if (!res.success) {
      toast.error("Gagal mengubah status arsip", res.error);
      return;
    }
    toast.success(
      subject.is_archived ? "Mata kuliah diaktifkan" : "Mata kuliah diarsipkan",
      subject.name
    );
    router.refresh();
  }

  async function handleConfirmDeleteOrArchive() {
    if (!deletingSubject) return;
    setDeleteLoading(true);
    try {
      if (deletingSubject.transaction_count > 0) {
        const res = await toggleArchiveSubjectAction(deletingSubject.id, true);
        if (!res.success) {
          toast.error("Gagal mengarsipkan mata kuliah", res.error);
          return;
        }
        toast.success(
          "Mata kuliah diarsipkan",
          "Riwayat transaksi tetap tersimpan utuh."
        );
      } else {
        const res = await deleteSubjectAction(deletingSubject.id);
        if (!res.success) {
          toast.error("Gagal menghapus mata kuliah", res.error);
          return;
        }
        toast.success("Mata kuliah dihapus", deletingSubject.name);
      }
      setDeletingSubject(null);
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan saat memproses mata kuliah.");
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#172B4D]">
            Mata Kuliah
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Kelola daftar mata kuliah, pantau jumlah pesanan, dan total pendapatan per mata kuliah.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#16845B] px-4 text-sm font-medium text-white shadow-xs hover:bg-[#126e4b] transition-colors shrink-0"
        >
          <Plus className="h-4 w-4" />
          Tambah Mata Kuliah
        </button>
      </div>

      {/* Search & Archive toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode atau nama mata kuliah..."
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-xs text-[#172B4D] placeholder:text-slate-400 focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
          />
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
          {archivedCount > 0 ? (
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-600">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#16845B] focus:ring-[#16845B]"
              />
              <span>Tampilkan arsip ({archivedCount})</span>
            </label>
          ) : null}
          <span className="text-slate-400">
            {formatNumber(filteredSubjects.length)} mata kuliah
          </span>
        </div>
      </div>

      {/* Subject Grid */}
      {filteredSubjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Tidak ada mata kuliah"
          description={
            search
              ? "Tidak ditemukan mata kuliah yang sesuai dengan pencarian."
              : "Tambahkan mata kuliah pertama untuk mulai mencatat transaksi."
          }
          action={
            !search ? (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16845B] px-3.5 text-xs font-medium text-white hover:bg-[#126e4b]"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Mata Kuliah
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSubjects.map((subject) => (
            <article
              key={subject.id}
              className={`rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(23,43,77,0.03)] flex flex-col justify-between gap-4 ${
                subject.is_archived ? "opacity-70" : ""
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-[#172B4D]">
                    {subject.code}
                  </span>
                  <div className="flex items-center gap-1">
                    {subject.is_archived ? (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                        Diarsipkan
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => openEditModal(subject)}
                      title="Edit mata kuliah"
                      aria-label={`Edit ${subject.name}`}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#172B4D]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {subject.is_archived ? (
                      <button
                        type="button"
                        onClick={() => handleToggleArchive(subject)}
                        title="Aktifkan kembali"
                        aria-label={`Aktifkan ${subject.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-[#EAF5EF] hover:text-[#16845B]"
                      >
                        <ArchiveRestore className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeletingSubject(subject)}
                        title={
                          subject.transaction_count > 0
                            ? "Arsipkan mata kuliah"
                            : "Hapus mata kuliah"
                        }
                        aria-label={`Hapus ${subject.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        {subject.transaction_count > 0 ? (
                          <Archive className="h-3.5 w-3.5" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <Link
                  href={`/mata-kuliah/${subject.id}`}
                  className="block group"
                >
                  <h2 className="text-sm font-semibold text-[#172B4D] group-hover:text-[#16845B] transition-colors line-clamp-2">
                    {subject.name}
                  </h2>
                </Link>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] p-3">
                  <div>
                    <p className="text-[11px] text-slate-500">Jumlah Transaksi</p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#172B4D]">
                      {formatNumber(subject.transaction_count)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Total Pendapatan</p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#16845B]">
                      {formatIDR(subject.total_revenue)}
                    </p>
                  </div>
                </div>

                <Link
                  href={`/mata-kuliah/${subject.id}`}
                  className="inline-flex w-full items-center justify-between rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#172B4D] hover:bg-slate-50 transition-colors"
                >
                  <span>Lihat detail &amp; transaksi</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingSubject ? "Edit Mata Kuliah" : "Tambah Mata Kuliah"}
        description="Kode mata kuliah harus unik dan nama minimal 2 karakter."
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError ? (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="subject-code"
              className="block text-xs font-medium text-[#172B4D]"
            >
              Kode Mata Kuliah <span className="text-rose-500">*</span>
            </label>
            <input
              id="subject-code"
              type="text"
              required
              maxLength={32}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Contoh: 26SMJ0001"
              className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 font-mono text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="subject-name"
              className="block text-xs font-medium text-[#172B4D]"
            >
              Nama Mata Kuliah <span className="text-rose-500">*</span>
            </label>
            <input
              id="subject-name"
              type="text"
              required
              maxLength={160}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Akuntansi Dasar"
              className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
            <button
              type="button"
              disabled={formLoading}
              onClick={() => setFormOpen(false)}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#16845B] px-5 text-sm font-medium text-white hover:bg-[#126e4b] disabled:opacity-60"
            >
              {formLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {editingSubject ? "Simpan Perubahan" : "Simpan Mata Kuliah"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete or Archive Confirmation */}
      <ConfirmDialog
        open={!!deletingSubject}
        onClose={() => setDeletingSubject(null)}
        onConfirm={handleConfirmDeleteOrArchive}
        variant={
          deletingSubject && deletingSubject.transaction_count > 0
            ? "warning"
            : "danger"
        }
        title={
          deletingSubject && deletingSubject.transaction_count > 0
            ? "Arsipkan Mata Kuliah?"
            : "Hapus Mata Kuliah?"
        }
        description={
          deletingSubject
            ? deletingSubject.transaction_count > 0
              ? `Mata kuliah "${deletingSubject.name}" memiliki ${deletingSubject.transaction_count} transaksi historis. Agar laporan keuangan historis tidak hilang, mata kuliah ini akan diarsipkan (disembunyikan dari pilihan transaksi baru).`
              : `Mata kuliah "${deletingSubject.name}" (${deletingSubject.code}) belum memiliki transaksi dan akan dihapus permanen.`
            : ""
        }
        confirmLabel={
          deletingSubject && deletingSubject.transaction_count > 0
            ? "Arsipkan"
            : "Hapus Permanen"
        }
        loading={deleteLoading}
      />
    </div>
  );
}
