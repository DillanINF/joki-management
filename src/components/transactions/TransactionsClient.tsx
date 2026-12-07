"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownUp,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  FilterX,
  Plus,
  ReceiptText,
  Search,
  Trash2,
} from "lucide-react";
import {
  deleteTransactionAction,
  quickUpdateTransactionStatusAction,
} from "@/actions/transactions";
import { TransactionDetailModal } from "@/components/transactions/TransactionDetailModal";
import { TransactionFormModal } from "@/components/transactions/TransactionFormModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  PaymentStatusBadge,
  WorkStatusBadge,
} from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import {
  PAYMENT_STATUS_OPTIONS,
  WORK_STATUS_OPTIONS,
} from "@/lib/constants";
import { formatDateShort, formatIDR, formatNumber } from "@/lib/format";
import type {
  PaymentStatus,
  ServiceType,
  Subject,
  TransactionWithRelations,
  WorkStatus,
} from "@/types/database";

type SortField = "date" | "amount" | "subject";
type SortDirection = "asc" | "desc";

interface TransactionsClientProps {
  transactions: TransactionWithRelations[];
  subjects: Subject[];
  serviceTypes: ServiceType[];
  defaultNotes?: string;
}

export function TransactionsClient({
  transactions,
  subjects,
  serviceTypes,
  defaultNotes = "",
}: TransactionsClientProps) {
  const router = useRouter();
  const toast = useToast();

  // Filters
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [workStatusFilter, setWorkStatusFilter] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Sorting & Pagination
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingTrx, setEditingTrx] =
    useState<TransactionWithRelations | null>(null);
  const [detailTrx, setDetailTrx] =
    useState<TransactionWithRelations | null>(null);
  const [deletingTrx, setDeletingTrx] =
    useState<TransactionWithRelations | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const hasActiveFilters =
    search.trim() !== "" ||
    subjectFilter !== "" ||
    serviceFilter !== "" ||
    workStatusFilter !== "" ||
    paymentStatusFilter !== "" ||
    startDate !== "" ||
    endDate !== "";

  function resetFilters() {
    setSearch("");
    setSubjectFilter("");
    setServiceFilter("");
    setWorkStatusFilter("");
    setPaymentStatusFilter("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection(field === "subject" ? "asc" : "desc");
    }
    setPage(1);
  }

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = transactions.filter((trx) => {
      if (subjectFilter && trx.subject_id !== subjectFilter) return false;
      if (serviceFilter && trx.service_type_id !== serviceFilter) return false;
      if (workStatusFilter && trx.work_status !== workStatusFilter) return false;
      if (paymentStatusFilter && trx.payment_status !== paymentStatusFilter)
        return false;

      const dateStr = trx.transaction_date.slice(0, 10);
      if (startDate && dateStr < startDate) return false;
      if (endDate && dateStr > endDate) return false;

      if (q) {
        const hay = [
          trx.transaction_number,
          trx.description,
          trx.notes ?? "",
          trx.subject?.name ?? "",
          trx.subject?.code ?? "",
          trx.service_type?.name ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === "date") {
        cmp = a.transaction_date.localeCompare(b.transaction_date);
        if (cmp === 0) cmp = a.created_at.localeCompare(b.created_at);
      } else if (sortField === "amount") {
        cmp = a.amount - b.amount;
      } else {
        cmp = (a.subject?.name ?? "").localeCompare(b.subject?.name ?? "");
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });
  }, [
    transactions,
    search,
    subjectFilter,
    serviceFilter,
    workStatusFilter,
    paymentStatusFilter,
    startDate,
    endDate,
    sortField,
    sortDirection,
  ]);

  const totalFilteredRevenue = useMemo(
    () =>
      filteredAndSorted
        .filter((t) => t.work_status !== "dibatalkan")
        .reduce((sum, t) => sum + t.amount, 0),
    [filteredAndSorted]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSorted.length / pageSize)
  );
  const currentPage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * pageSize;
    return filteredAndSorted.slice(startIdx, startIdx + pageSize);
  }, [filteredAndSorted, currentPage, pageSize]);

  async function handleQuickStatus(
    id: string,
    updates: { work_status?: WorkStatus; payment_status?: PaymentStatus }
  ) {
    setUpdatingId(id);
    try {
      const res = await quickUpdateTransactionStatusAction(id, updates);
      if (!res.success) {
        toast.error("Gagal memperbarui status", res.error);
        return;
      }
      toast.success("Status diperbarui");
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan saat mengubah status.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingTrx) return;
    setDeleteLoading(true);
    try {
      const res = await deleteTransactionAction(deletingTrx.id);
      if (!res.success) {
        toast.error("Gagal menghapus transaksi", res.error);
        return;
      }
      toast.success("Transaksi dihapus", deletingTrx.description);
      setDeletingTrx(null);
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan saat menghapus transaksi.");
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
            Transaksi Joki
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Kelola seluruh pesanan tugas akademik, progres pengerjaan, dan status pembayaran.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingTrx(null);
            setFormOpen(true);
          }}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#16845B] px-4 text-sm font-medium text-white shadow-xs hover:bg-[#126e4b] transition-colors shrink-0"
        >
          <Plus className="h-4 w-4" />
          Tambah Transaksi
        </button>
      </div>

      {/* Filters Toolbar */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_3px_rgba(23,43,77,0.03)] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2 lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nomor transaksi, detail pesanan, mata kuliah, atau catatan..."
              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-xs text-[#172B4D] placeholder:text-slate-400 focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
            />
          </div>

          <select
            aria-label="Filter mata kuliah"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs text-[#172B4D] focus:border-[#172B4D] focus:outline-none"
          >
            <option value="">Semua Mata Kuliah</option>
            {subjects.map((subj) => (
              <option key={subj.id} value={subj.id}>
                {subj.code} — {subj.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter jenis layanan"
            value={serviceFilter}
            onChange={(e) => {
              setServiceFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs text-[#172B4D] focus:border-[#172B4D] focus:outline-none"
          >
            <option value="">Semua Jenis Layanan</option>
            {serviceTypes.map((srv) => (
              <option key={srv.id} value={srv.id}>
                {srv.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            aria-label="Filter status pengerjaan"
            value={workStatusFilter}
            onChange={(e) => {
              setWorkStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs text-[#172B4D] focus:border-[#172B4D] focus:outline-none"
          >
            <option value="">Semua Status Pengerjaan</option>
            {WORK_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter status pembayaran"
            value={paymentStatusFilter}
            onChange={(e) => {
              setPaymentStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs text-[#172B4D] focus:border-[#172B4D] focus:outline-none"
          >
            <option value="">Semua Status Pembayaran</option>
            {PAYMENT_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              aria-label="Dari tanggal"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-xs text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
            />
          </div>

          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              aria-label="Sampai tanggal"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-xs text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
            />
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-2">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 w-full lg:w-auto items-center justify-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <FilterX className="h-3.5 w-3.5" />
                Reset Filter
              </button>
            ) : (
              <span className="text-[11px] text-slate-400">
                {formatNumber(filteredAndSorted.length)} hasil
              </span>
            )}
          </div>
        </div>

        {/* Filter result feedback bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3 text-xs text-slate-500">
          <span>
            Menampilkan{" "}
            <strong className="text-[#172B4D]">
              {formatNumber(filteredAndSorted.length)}
            </strong>{" "}
            transaksi{hasActiveFilters ? " sesuai filter" : ""}
          </span>
          <span>
            Total nilai aktif:{" "}
            <strong className="text-[#16845B] tabular-nums">
              {formatIDR(totalFilteredRevenue)}
            </strong>
          </span>
        </div>
      </section>

      {/* Content */}
      {filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title={
            hasActiveFilters
              ? "Tidak ada transaksi yang cocok"
              : "Belum ada transaksi tercatat"
          }
          description={
            hasActiveFilters
              ? "Coba ubah kata kunci pencarian atau reset filter untuk melihat semua transaksi."
              : "Tambahkan transaksi pesanan tugas pertama Anda sekarang."
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#172B4D] hover:bg-slate-50"
              >
                <FilterX className="h-3.5 w-3.5" />
                Reset Filter
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16845B] px-3.5 text-xs font-medium text-white hover:bg-[#126e4b]"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Transaksi
              </button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(23,43,77,0.03)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3 w-14">No.</th>
                    <th className="px-4 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort("date")}
                        className="inline-flex items-center gap-1 hover:text-[#172B4D]"
                      >
                        Tanggal
                        <ArrowDownUp className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort("subject")}
                        className="inline-flex items-center gap-1 hover:text-[#172B4D]"
                      >
                        Mata Kuliah
                        <ArrowDownUp className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3">Jenis Joki</th>
                    <th className="px-4 py-3">Detail Pesanan</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort("amount")}
                        className="inline-flex items-center gap-1 hover:text-[#172B4D]"
                      >
                        Pendapatan
                        <ArrowDownUp className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3">Status Pengerjaan</th>
                    <th className="px-4 py-3">Status Pembayaran</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {paginatedRows.map((trx, idx) => {
                    const rowNumber = (currentPage - 1) * pageSize + idx + 1;
                    const isUpdating = updatingId === trx.id;
                    return (
                      <tr
                        key={trx.id}
                        className="hover:bg-[#F7F8FA]/80 transition-colors"
                      >
                        <td className="px-4 py-3 text-xs tabular-nums text-slate-500">
                          <div>{rowNumber}</div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {trx.transaction_number}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                          {formatDateShort(trx.transaction_date)}
                        </td>
                        <td className="px-4 py-3 max-w-[200px]">
                          <p className="truncate text-xs font-medium text-[#172B4D]">
                            {trx.subject?.name ?? "-"}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400">
                            {trx.subject?.code ?? ""}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                          {trx.service_type?.name ?? "-"}
                        </td>
                        <td className="px-4 py-3 max-w-[240px]">
                          <p className="truncate text-xs text-[#172B4D]">
                            {trx.description}
                          </p>
                          {trx.notes ? (
                            <p className="truncate text-[11px] text-slate-400">
                              {trx.notes}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums text-[#172B4D] whitespace-nowrap">
                          {formatIDR(trx.amount)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <select
                            aria-label={`Ubah status pengerjaan ${trx.description}`}
                            disabled={isUpdating}
                            value={trx.work_status}
                            onChange={(e) =>
                              handleQuickStatus(trx.id, {
                                work_status: e.target.value as WorkStatus,
                              })
                            }
                            className="h-7 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs text-[#172B4D] focus:border-[#172B4D] focus:outline-none disabled:opacity-50"
                          >
                            {WORK_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={isUpdating}
                            title="Klik untuk ubah status pembayaran"
                            onClick={() =>
                              handleQuickStatus(trx.id, {
                                payment_status:
                                  trx.payment_status === "sudah_dibayar"
                                    ? "belum_dibayar"
                                    : "sudah_dibayar",
                              })
                            }
                            className="disabled:opacity-50 transition-opacity hover:opacity-80"
                          >
                            <PaymentStatusBadge status={trx.payment_status} />
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setDetailTrx(trx)}
                              title="Detail transaksi"
                              aria-label="Detail transaksi"
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#172B4D]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTrx(trx);
                                setFormOpen(true);
                              }}
                              title="Edit transaksi"
                              aria-label="Edit transaksi"
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#172B4D]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTrx(trx)}
                              title="Hapus transaksi"
                              aria-label="Hapus transaksi"
                              className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {paginatedRows.map((trx, idx) => {
              const rowNumber = (currentPage - 1) * pageSize + idx + 1;
              return (
                <div
                  key={trx.id}
                  className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_2px_rgba(23,43,77,0.03)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono text-slate-400">
                        #{rowNumber} · {trx.transaction_number} ·{" "}
                        {formatDateShort(trx.transaction_date)}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#172B4D]">
                        {trx.subject?.name ?? "-"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {trx.service_type?.name ?? "-"} — {trx.description}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold tabular-nums text-[#172B4D]">
                      {formatIDR(trx.amount)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <WorkStatusBadge status={trx.work_status} />
                    <button
                      type="button"
                      disabled={updatingId === trx.id}
                      onClick={() =>
                        handleQuickStatus(trx.id, {
                          payment_status:
                            trx.payment_status === "sudah_dibayar"
                              ? "belum_dibayar"
                              : "sudah_dibayar",
                        })
                      }
                    >
                      <PaymentStatusBadge status={trx.payment_status} />
                    </button>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-[#E5E7EB] pt-2.5">
                    <button
                      type="button"
                      onClick={() => setDetailTrx(trx)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 text-xs font-medium text-slate-700"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Detail
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTrx(trx);
                        setFormOpen(true);
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 text-xs font-medium text-slate-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingTrx(trx)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 px-2.5 text-xs font-medium text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span>Baris per halaman:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs text-[#172B4D]"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
              <span className="text-slate-400">
                {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filteredAndSorted.length)} dari{" "}
                {filteredAndSorted.length}
              </span>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </button>
              <span className="tabular-nums font-medium text-[#172B4D]">
                Hal. {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Modals */}
      <TransactionFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTrx(null);
        }}
        subjects={subjects}
        serviceTypes={serviceTypes}
        transaction={editingTrx}
        defaultNotes={defaultNotes}
      />

      <TransactionDetailModal
        transaction={detailTrx}
        onClose={() => setDetailTrx(null)}
        onEdit={(trx) => {
          setEditingTrx(trx);
          setFormOpen(true);
        }}
      />

      <ConfirmDialog
        open={!!deletingTrx}
        onClose={() => setDeletingTrx(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Transaksi?"
        description={
          deletingTrx
            ? `Transaksi "${deletingTrx.description}" (${formatIDR(deletingTrx.amount)}) akan dihapus permanen dari database.`
            : ""
        }
        confirmLabel="Hapus Permanen"
        loading={deleteLoading}
      />
    </div>
  );
}
