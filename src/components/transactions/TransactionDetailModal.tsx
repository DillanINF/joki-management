"use client";

import React from "react";
import Link from "next/link";
import { Calendar, Edit3, ExternalLink, FileText } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  PaymentStatusBadge,
  WorkStatusBadge,
} from "@/components/ui/StatusBadge";
import { formatDateShort, formatIDR } from "@/lib/format";
import type { TransactionWithRelations } from "@/types/database";

interface TransactionDetailModalProps {
  transaction: TransactionWithRelations | null;
  onClose: () => void;
  onEdit: (trx: TransactionWithRelations) => void;
}

export function TransactionDetailModal({
  transaction,
  onClose,
  onEdit,
}: TransactionDetailModalProps) {
  if (!transaction) return null;

  return (
    <Modal
      open={!!transaction}
      onClose={onClose}
      title="Detail Transaksi"
      description={`No. Referensi: ${transaction.transaction_number}`}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Nominal Pendapatan
            </p>
            <p className="mt-0.5 text-xl font-semibold tabular-nums text-[#172B4D]">
              {formatIDR(transaction.amount)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <WorkStatusBadge status={transaction.work_status} />
            <PaymentStatusBadge status={transaction.payment_status} />
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg border border-[#E5E7EB] p-3">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <Calendar className="h-3.5 w-3.5" />
              Tanggal Transaksi
            </dt>
            <dd className="mt-1 font-medium text-[#172B4D]">
              {formatDateShort(transaction.transaction_date)}
            </dd>
          </div>

          <div className="rounded-lg border border-[#E5E7EB] p-3">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <FileText className="h-3.5 w-3.5" />
              Jenis Layanan
            </dt>
            <dd className="mt-1 font-medium text-[#172B4D]">
              {transaction.service_type?.name ?? "-"}
            </dd>
          </div>

          <div className="sm:col-span-2 rounded-lg border border-[#E5E7EB] p-3">
            <dt className="text-[11px] font-medium text-slate-400">
              Mata Kuliah
            </dt>
            <dd className="mt-1 flex items-center justify-between gap-2">
              <span className="font-medium text-[#172B4D]">
                {transaction.subject
                  ? `${transaction.subject.code} — ${transaction.subject.name}`
                  : "-"}
              </span>
              {transaction.subject ? (
                <Link
                  href={`/mata-kuliah/${transaction.subject.id}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#16845B] hover:underline shrink-0"
                >
                  Lihat MK
                  <ExternalLink className="h-3 w-3" />
                </Link>
              ) : null}
            </dd>
          </div>

          <div className="sm:col-span-2 rounded-lg border border-[#E5E7EB] p-3">
            <dt className="text-[11px] font-medium text-slate-400">
              Detail Pesanan
            </dt>
            <dd className="mt-1 text-[#172B4D] leading-relaxed">
              {transaction.description}
            </dd>
          </div>

          <div className="sm:col-span-2 rounded-lg border border-[#E5E7EB] p-3">
            <dt className="text-[11px] font-medium text-slate-400">
              Catatan Tambahan
            </dt>
            <dd className="mt-1 text-slate-600 whitespace-pre-line leading-relaxed">
              {transaction.notes?.trim() ? transaction.notes : "Tidak ada catatan."}
            </dd>
          </div>
        </dl>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => {
              const trx = transaction;
              onClose();
              onEdit(trx);
            }}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#172B4D] px-4 text-sm font-medium text-white hover:bg-[#10203b] transition-colors"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Transaksi
          </button>
        </div>
      </div>
    </Modal>
  );
}
