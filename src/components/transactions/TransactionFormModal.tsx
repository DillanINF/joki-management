"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import {
  createTransactionAction,
  updateTransactionAction,
} from "@/actions/transactions";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import {
  PAYMENT_STATUS_OPTIONS,
  WORK_STATUS_OPTIONS,
} from "@/lib/constants";
import { formatIDR, toLocalDateISO } from "@/lib/format";
import { transactionSchema } from "@/lib/validators";
import type {
  PaymentStatus,
  ServiceType,
  Subject,
  TransactionWithRelations,
  WorkStatus,
} from "@/types/database";

interface TransactionFormModalProps {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  serviceTypes: ServiceType[];
  transaction?: TransactionWithRelations | null;
  defaultSubjectId?: string;
  defaultNotes?: string;
}

export function TransactionFormModal(props: TransactionFormModalProps) {
  const { open, onClose, transaction } = props;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={transaction ? "Edit Transaksi Joki" : "Tambah Transaksi Baru"}
      description={
        transaction
          ? `Nomor transaksi: ${transaction.transaction_number}`
          : "Catat pesanan tugas baru untuk mata kuliah dan layanan terkait."
      }
      maxWidthClass="max-w-xl"
    >
      {open ? (
        <TransactionFormContent
          key={transaction?.id ?? `new-${props.defaultSubjectId ?? "all"}`}
          {...props}
        />
      ) : null}
    </Modal>
  );
}

function TransactionFormContent({
  onClose,
  subjects,
  serviceTypes,
  transaction,
  defaultSubjectId,
  defaultNotes = "",
}: TransactionFormModalProps) {
  const router = useRouter();
  const toast = useToast();
  const isEditing = !!transaction;

  const availableSubjects = useMemo(
    () =>
      subjects.filter(
        (s) => !s.is_archived || s.id === transaction?.subject_id
      ),
    [subjects, transaction?.subject_id]
  );

  const availableServices = useMemo(
    () =>
      serviceTypes.filter(
        (s) => !s.is_archived || s.id === transaction?.service_type_id
      ),
    [serviceTypes, transaction?.service_type_id]
  );

  const [transactionDate, setTransactionDate] = useState(
    transaction ? transaction.transaction_date.slice(0, 10) : toLocalDateISO()
  );
  const [subjectId, setSubjectId] = useState(
    transaction?.subject_id ?? defaultSubjectId ?? availableSubjects[0]?.id ?? ""
  );
  const [serviceTypeId, setServiceTypeId] = useState(
    transaction?.service_type_id ?? availableServices[0]?.id ?? ""
  );
  const [description, setDescription] = useState(transaction?.description ?? "");
  const [amountInput, setAmountInput] = useState(
    transaction ? String(transaction.amount) : ""
  );
  const [workStatus, setWorkStatus] = useState<WorkStatus>(
    transaction?.work_status ?? "menunggu"
  );
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(
    transaction?.payment_status ?? "belum_dibayar"
  );
  const [notes, setNotes] = useState(transaction?.notes ?? defaultNotes);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const numericAmountPreview = Number(amountInput.replace(/[^\d]/g, "")) || 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const cleanedAmount = amountInput.replace(/[^\d]/g, "");
    const payload = {
      transaction_date: transactionDate,
      subject_id: subjectId,
      service_type_id: serviceTypeId,
      description,
      amount: cleanedAmount === "" ? -1 : Number(cleanedAmount),
      work_status: workStatus,
      payment_status: paymentStatus,
      notes,
    };

    const parsed = transactionSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Periksa kembali isian formulir."
      );
      return;
    }

    setLoading(true);
    try {
      const result = isEditing
        ? await updateTransactionAction(transaction.id, parsed.data)
        : await createTransactionAction(parsed.data);

      if (!result.success) {
        setErrorMsg(result.error);
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }

      toast.success(
        isEditing ? "Transaksi diperbarui" : "Transaksi ditambahkan",
        `${result.data.description} (${formatIDR(result.data.amount)})`
      );
      onClose();
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan saat menyimpan transaksi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMsg ? (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="trx-date"
            className="block text-xs font-medium text-[#172B4D]"
          >
            Tanggal Transaksi <span className="text-rose-500">*</span>
          </label>
          <input
            id="trx-date"
            type="date"
            required
            value={transactionDate}
            onChange={(e) => setTransactionDate(e.target.value)}
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
          />
          {fieldErrors.transaction_date?.[0] ? (
            <p className="text-[11px] text-rose-600">
              {fieldErrors.transaction_date[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="trx-amount"
            className="block text-xs font-medium text-[#172B4D]"
          >
            Nominal Pendapatan (Rp) <span className="text-rose-500">*</span>
          </label>
          <input
            id="trx-amount"
            type="text"
            inputMode="numeric"
            required
            value={amountInput}
            onChange={(e) =>
              setAmountInput(e.target.value.replace(/[^\d]/g, ""))
            }
            placeholder="Contoh: 50000"
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm tabular-nums text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
          />
          <div className="flex items-center justify-between">
            {fieldErrors.amount?.[0] ? (
              <p className="text-[11px] text-rose-600">
                {fieldErrors.amount[0]}
              </p>
            ) : (
              <span className="text-[11px] text-slate-400">
                Terformat:{" "}
                <strong className="text-[#16845B]">
                  {formatIDR(numericAmountPreview)}
                </strong>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="trx-subject"
            className="block text-xs font-medium text-[#172B4D]"
          >
            Mata Kuliah <span className="text-rose-500">*</span>
          </label>
          <select
            id="trx-subject"
            required
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
          >
            <option value="">Pilih mata kuliah</option>
            {availableSubjects.map((subj) => (
              <option key={subj.id} value={subj.id}>
                {subj.code} — {subj.name}
                {subj.is_archived ? " (Diarsipkan)" : ""}
              </option>
            ))}
          </select>
          {fieldErrors.subject_id?.[0] ? (
            <p className="text-[11px] text-rose-600">
              {fieldErrors.subject_id[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="trx-service"
            className="block text-xs font-medium text-[#172B4D]"
          >
            Jenis Layanan <span className="text-rose-500">*</span>
          </label>
          <select
            id="trx-service"
            required
            value={serviceTypeId}
            onChange={(e) => setServiceTypeId(e.target.value)}
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
          >
            <option value="">Pilih jenis layanan</option>
            {availableServices.map((srv) => (
              <option key={srv.id} value={srv.id}>
                {srv.name}
                {srv.is_archived ? " (Diarsipkan)" : ""}
              </option>
            ))}
          </select>
          {fieldErrors.service_type_id?.[0] ? (
            <p className="text-[11px] text-rose-600">
              {fieldErrors.service_type_id[0]}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="trx-desc"
          className="block text-xs font-medium text-[#172B4D]"
        >
          Detail Pesanan <span className="text-rose-500">*</span>
        </label>
        <input
          id="trx-desc"
          type="text"
          required
          maxLength={255}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Contoh: Makalah Analisis Laporan Keuangan (8 halaman)"
          className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
        />
        {fieldErrors.description?.[0] ? (
          <p className="text-[11px] text-rose-600">
            {fieldErrors.description[0]}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="trx-work-status"
            className="block text-xs font-medium text-[#172B4D]"
          >
            Status Pengerjaan <span className="text-rose-500">*</span>
          </label>
          <select
            id="trx-work-status"
            value={workStatus}
            onChange={(e) => setWorkStatus(e.target.value as WorkStatus)}
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
          >
            {WORK_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="trx-payment-status"
            className="block text-xs font-medium text-[#172B4D]"
          >
            Status Pembayaran <span className="text-rose-500">*</span>
          </label>
          <select
            id="trx-payment-status"
            value={paymentStatus}
            onChange={(e) =>
              setPaymentStatus(e.target.value as PaymentStatus)
            }
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
          >
            {PAYMENT_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="trx-notes"
          className="block text-xs font-medium text-[#172B4D]"
        >
          Catatan Tambahan
        </label>
        <textarea
          id="trx-notes"
          rows={3}
          maxLength={1000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Catatan deadline, format file, kontak klien, atau revisi..."
          className="w-full rounded-lg border border-[#E5E7EB] bg-white p-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
        />
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
        <button
          type="button"
          disabled={loading}
          onClick={onClose}
          className="inline-flex h-10 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#16845B] px-5 text-sm font-medium text-white hover:bg-[#126e4b] disabled:opacity-60 transition-colors"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {isEditing ? "Simpan Perubahan" : "Simpan Transaksi"}
        </button>
      </div>
    </form>
  );
}
