"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Edit3,
  Eye,
  Plus,
  ReceiptText,
  Trash2,
} from "lucide-react";
import { deleteTransactionAction } from "@/actions/transactions";
import { TransactionDetailModal } from "@/components/transactions/TransactionDetailModal";
import { TransactionFormModal } from "@/components/transactions/TransactionFormModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  PaymentStatusBadge,
  WorkStatusBadge,
} from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { formatDateShort, formatIDR, formatNumber } from "@/lib/format";
import type {
  ServiceType,
  Subject,
  SubjectWithStats,
  TransactionWithRelations,
} from "@/types/database";

interface SubjectDetailClientProps {
  subject: SubjectWithStats;
  transactions: TransactionWithRelations[];
  allSubjects: Subject[];
  allServiceTypes: ServiceType[];
}

export function SubjectDetailClient({
  subject,
  transactions,
  allSubjects,
  allServiceTypes,
}: SubjectDetailClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editingTrx, setEditingTrx] =
    useState<TransactionWithRelations | null>(null);
  const [detailTrx, setDetailTrx] =
    useState<TransactionWithRelations | null>(null);
  const [deletingTrx, setDeletingTrx] =
    useState<TransactionWithRelations | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  async function handleDelete() {
    if (!deletingTrx) return;
    setDeleteLoading(true);
    try {
      const res = await deleteTransactionAction(deletingTrx.id);
      if (!res.success) {
        toast.error("Gagal menghapus transaksi", res.error);
        return;
      }
      toast.success("Transaksi dihapus");
      setDeletingTrx(null);
      router.refresh();
    } catch {
      toast.error("Gagal menghapus transaksi.");
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/mata-kuliah"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#172B4D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Mata Kuliah
        </Link>

        <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-white border border-[#E5E7EB] px-2.5 py-0.5 font-mono text-xs font-medium text-[#172B4D]">
                {subject.code}
              </span>
              {subject.is_archived ? (
                <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                  Diarsipkan
                </span>
              ) : null}
            </div>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#172B4D]">
              {subject.name}
            </h1>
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
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <p className="text-xs text-slate-500">Total Transaksi</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#172B4D]">
            {formatNumber(subject.transaction_count)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <p className="text-xs text-slate-500">Total Pendapatan</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#16845B]">
            {formatIDR(subject.total_revenue)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <p className="text-xs text-slate-500">Sudah Dibayar</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#172B4D]">
            {formatIDR(subject.paid_revenue)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <p className="text-xs text-slate-500">Belum Dibayar</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-amber-700">
            {formatIDR(subject.unpaid_revenue)}
          </p>
        </div>
      </div>

      {/* Linked Transactions */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(23,43,77,0.03)] overflow-hidden">
        <div className="border-b border-[#E5E7EB] px-5 py-4">
          <h2 className="text-base font-semibold text-[#172B4D]">
            Riwayat Transaksi Terhubung
          </h2>
          <p className="text-xs text-slate-500">
            Seluruh pesanan yang tercatat untuk mata kuliah {subject.name}.
          </p>
        </div>

        {transactions.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={ReceiptText}
              title="Belum ada transaksi untuk mata kuliah ini"
              description="Tambahkan pesanan pertama untuk mata kuliah ini."
              action={
                <button
                  type="button"
                  onClick={() => setFormOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16845B] px-3.5 text-xs font-medium text-white hover:bg-[#126e4b]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Transaksi
                </button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">No.</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Jenis Layanan</th>
                  <th className="px-4 py-3">Detail Pesanan</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                  <th className="px-4 py-3">Pengerjaan</th>
                  <th className="px-4 py-3">Pembayaran</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {transactions.map((trx, idx) => (
                  <tr
                    key={trx.id}
                    className="hover:bg-[#F7F8FA]/80 transition-colors"
                  >
                    <td className="px-4 py-3 text-xs tabular-nums text-slate-500">
                      <div>{idx + 1}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {trx.transaction_number}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateShort(trx.transaction_date)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#172B4D] whitespace-nowrap">
                      {trx.service_type?.name ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 max-w-xs">
                      <p className="truncate">{trx.description}</p>
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums text-[#172B4D] whitespace-nowrap">
                      {formatIDR(trx.amount)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <WorkStatusBadge status={trx.work_status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <PaymentStatusBadge status={trx.payment_status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailTrx(trx)}
                          title="Detail"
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
                          title="Edit"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#172B4D]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTrx(trx)}
                          title="Hapus"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <TransactionFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTrx(null);
        }}
        subjects={allSubjects}
        serviceTypes={allServiceTypes}
        transaction={editingTrx}
        defaultSubjectId={subject.id}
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
        onConfirm={handleDelete}
        title="Hapus Transaksi?"
        description={
          deletingTrx
            ? `Transaksi "${deletingTrx.description}" (${formatIDR(deletingTrx.amount)}) akan dihapus permanen.`
            : ""
        }
        confirmLabel="Hapus"
        loading={deleteLoading}
      />
    </div>
  );
}
