"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  Briefcase,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  createServiceTypeAction,
  deleteServiceTypeAction,
  toggleArchiveServiceTypeAction,
  updateServiceTypeAction,
} from "@/actions/services";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import { formatIDR, formatNumber } from "@/lib/format";
import { serviceTypeSchema } from "@/lib/validators";
import type { ServiceTypeWithStats } from "@/types/database";

interface ServicesClientProps {
  services: ServiceTypeWithStats[];
}

export function ServicesClient({ services }: ServicesClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingService, setEditingService] =
    useState<ServiceTypeWithStats | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingService, setDeletingService] =
    useState<ServiceTypeWithStats | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (!showArchived && s.is_archived) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [services, search, showArchived]);

  const archivedCount = useMemo(
    () => services.filter((s) => s.is_archived).length,
    [services]
  );

  function openAddModal() {
    setEditingService(null);
    setName("");
    setDescription("");
    setFormError(null);
    setFormOpen(true);
  }

  function openEditModal(service: ServiceTypeWithStats) {
    setEditingService(service);
    setName(service.name);
    setDescription(service.description ?? "");
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = serviceTypeSchema.safeParse({ name, description });
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Data jenis layanan tidak valid."
      );
      return;
    }

    setFormLoading(true);
    try {
      const res = editingService
        ? await updateServiceTypeAction(editingService.id, parsed.data)
        : await createServiceTypeAction(parsed.data);

      if (!res.success) {
        setFormError(res.error);
        return;
      }

      toast.success(
        editingService ? "Layanan diperbarui" : "Layanan ditambahkan",
        res.data.name
      );
      setFormOpen(false);
      router.refresh();
    } catch {
      setFormError("Terjadi kesalahan saat menyimpan jenis layanan.");
    } finally {
      setFormLoading(false);
    }
  }

  async function handleToggleArchive(service: ServiceTypeWithStats) {
    const res = await toggleArchiveServiceTypeAction(
      service.id,
      !service.is_archived
    );
    if (!res.success) {
      toast.error("Gagal mengubah status arsip", res.error);
      return;
    }
    toast.success(
      service.is_archived ? "Layanan diaktifkan" : "Layanan diarsipkan",
      service.name
    );
    router.refresh();
  }

  async function handleConfirmDeleteOrArchive() {
    if (!deletingService) return;
    setDeleteLoading(true);
    try {
      if (deletingService.usage_count > 0) {
        const res = await toggleArchiveServiceTypeAction(
          deletingService.id,
          true
        );
        if (!res.success) {
          toast.error("Gagal mengarsipkan layanan", res.error);
          return;
        }
        toast.success(
          "Layanan diarsipkan",
          "Riwayat transaksi tetap terjaga."
        );
      } else {
        const res = await deleteServiceTypeAction(deletingService.id);
        if (!res.success) {
          toast.error("Gagal menghapus layanan", res.error);
          return;
        }
        toast.success("Jenis layanan dihapus", deletingService.name);
      }
      setDeletingService(null);
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan saat memproses layanan.");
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
            Jenis Layanan
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Atur kategori jasa pengerjaan tugas secara fleksibel beserta statistik penggunaannya.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#16845B] px-4 text-sm font-medium text-white shadow-xs hover:bg-[#126e4b] transition-colors shrink-0"
        >
          <Plus className="h-4 w-4" />
          Tambah Layanan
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
            placeholder="Cari jenis layanan..."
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
            {formatNumber(filteredServices.length)} layanan
          </span>
        </div>
      </div>

      {/* List */}
      {filteredServices.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Tidak ada jenis layanan"
          description="Tambahkan jenis layanan baru seperti Makalah, PPT, atau Proposal."
          action={
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16845B] px-3.5 text-xs font-medium text-white hover:bg-[#126e4b]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Layanan
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredServices.map((service) => (
            <article
              key={service.id}
              className={`rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(23,43,77,0.03)] flex flex-col justify-between gap-4 ${
                service.is_archived ? "opacity-70" : ""
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[#172B4D] truncate">
                      {service.name}
                    </h2>
                    {service.is_archived ? (
                      <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                        Diarsipkan
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(service)}
                      title="Edit layanan"
                      aria-label={`Edit ${service.name}`}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#172B4D]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {service.is_archived ? (
                      <button
                        type="button"
                        onClick={() => handleToggleArchive(service)}
                        title="Aktifkan kembali"
                        aria-label={`Aktifkan ${service.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-[#EAF5EF] hover:text-[#16845B]"
                      >
                        <ArchiveRestore className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeletingService(service)}
                        title={
                          service.usage_count > 0
                            ? "Arsipkan layanan"
                            : "Hapus layanan"
                        }
                        aria-label={`Hapus ${service.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        {service.usage_count > 0 ? (
                          <Archive className="h-3.5 w-3.5" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-500 line-clamp-2 min-h-8">
                  {service.description?.trim()
                    ? service.description
                    : "Tidak ada deskripsi tambahan."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] p-3">
                <div>
                  <p className="text-[11px] text-slate-500">Penggunaan</p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#172B4D]">
                    {formatNumber(service.usage_count)} kali
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Total Pendapatan</p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#16845B]">
                    {formatIDR(service.total_revenue)}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingService ? "Edit Jenis Layanan" : "Tambah Jenis Layanan"}
        description="Layanan baru langsung tersedia di formulir tambah transaksi."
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
              htmlFor="service-name"
              className="block text-xs font-medium text-[#172B4D]"
            >
              Nama Layanan <span className="text-rose-500">*</span>
            </label>
            <input
              id="service-name"
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Olah Data SPSS / Excel"
              className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="service-desc"
              className="block text-xs font-medium text-[#172B4D]"
            >
              Deskripsi Layanan
            </label>
            <textarea
              id="service-desc"
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Penjelasan singkat ruang lingkup layanan..."
              className="w-full rounded-lg border border-[#E5E7EB] bg-white p-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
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
              {editingService ? "Simpan Perubahan" : "Simpan Layanan"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deletingService}
        onClose={() => setDeletingService(null)}
        onConfirm={handleConfirmDeleteOrArchive}
        variant={
          deletingService && deletingService.usage_count > 0
            ? "warning"
            : "danger"
        }
        title={
          deletingService && deletingService.usage_count > 0
            ? "Arsipkan Jenis Layanan?"
            : "Hapus Jenis Layanan?"
        }
        description={
          deletingService
            ? deletingService.usage_count > 0
              ? `Layanan "${deletingService.name}" sudah digunakan di ${deletingService.usage_count} transaksi historis. Layanan akan diarsipkan agar data transaksi lama tetap akurat.`
              : `Layanan "${deletingService.name}" belum pernah digunakan dan akan dihapus permanen.`
            : ""
        }
        confirmLabel={
          deletingService && deletingService.usage_count > 0
            ? "Arsipkan"
            : "Hapus Permanen"
        }
        loading={deleteLoading}
      />
    </div>
  );
}
