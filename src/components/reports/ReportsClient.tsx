"use client";

import { useMemo, useState } from "react";
import {
  Calculator,
  CalendarRange,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  ReceiptText,
  Wallet,
} from "lucide-react";
import {
  HorizontalBreakdownChart,
  type BreakdownItem,
} from "@/components/charts/HorizontalBreakdownChart";
import { RevenueChart } from "@/components/charts/RevenueChart";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  PaymentStatusBadge,
  WorkStatusBadge,
} from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import {
  buildDailySeriesForRange,
  buildMonthlySeriesForTransactions,
  calculateSummary,
  computeServiceTypeStats,
  computeSubjectStats,
  getPeriodDateRange,
  type ReportPeriod,
} from "@/lib/analytics";
import {
  exportTransactionsToCSV,
  exportTransactionsToExcel,
  exportTransactionsToPDF,
} from "@/lib/exports";
import {
  formatDateShort,
  formatIDR,
  formatNumber,
  toLocalDateISO,
} from "@/lib/format";
import { useClientNow } from "@/lib/useClientNow";
import type {
  ServiceType,
  Subject,
  TransactionWithRelations,
} from "@/types/database";

interface ReportsClientProps {
  businessName: string;
  transactions: TransactionWithRelations[];
  subjects: Subject[];
  serviceTypes: ServiceType[];
}

export function ReportsClient({
  businessName,
  transactions,
  subjects,
  serviceTypes,
}: ReportsClientProps) {
  const toast = useToast();

  const [period, setPeriod] = useState<ReportPeriod>("month");
  const [customStartOverride, setCustomStartOverride] = useState<string | null>(
    null
  );
  const [customEndOverride, setCustomEndOverride] = useState<string | null>(
    null
  );
  const nowDate = useClientNow();
  const [exportingType, setExportingType] = useState<
    "xlsx" | "csv" | "pdf" | null
  >(null);

  const customStart =
    customStartOverride ??
    (nowDate
      ? toLocalDateISO(new Date(nowDate.getFullYear(), nowDate.getMonth(), 1))
      : "");
  const customEnd =
    customEndOverride ?? (nowDate ? toLocalDateISO(nowDate) : "");

  const range = useMemo(
  () =>
    nowDate
      ? getPeriodDateRange(period, customStart, customEnd, nowDate)
      : { startDate: "", endDate: "", label: "Memuat..." },
  [period, customStart, customEnd, nowDate]
);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((trx) => {
      const dateStr = trx.transaction_date.slice(0, 10);
      if (range.startDate && dateStr < range.startDate) return false;
      if (range.endDate && dateStr > range.endDate) return false;
      return true;
    });
  }, [transactions, range]);

  const summary = useMemo(
    () => calculateSummary(filteredTransactions),
    [filteredTransactions]
  );

  const dailySeries = useMemo(
    () =>
      buildDailySeriesForRange(
        filteredTransactions,
        range.startDate,
        range.endDate
      ),
    [filteredTransactions, range.startDate, range.endDate]
  );

  const monthlySeries = useMemo(
    () => buildMonthlySeriesForTransactions(filteredTransactions),
    [filteredTransactions]
  );

  const subjectBreakdown = useMemo<BreakdownItem[]>(() => {
    return computeSubjectStats(subjects, filteredTransactions)
      .sort((a, b) => b.total_revenue - a.total_revenue)
      .map((s) => ({
        id: s.id,
        label: s.name,
        sublabel: s.code,
        count: s.transaction_count,
        amount: s.total_revenue,
      }));
  }, [subjects, filteredTransactions]);
  
  const serviceBreakdown = useMemo<BreakdownItem[]>(() => {
    return computeServiceTypeStats(serviceTypes, filteredTransactions)
      .sort((a, b) => b.total_revenue - a.total_revenue)
      .map((s) => ({
        id: s.id,
        label: s.name,
        count: s.usage_count,
        amount: s.total_revenue,
      }));
  }, [serviceTypes, filteredTransactions]);

  async function handleExport(type: "xlsx" | "csv" | "pdf") {
    if (filteredTransactions.length === 0) {
      toast.info(
        "Tidak ada data untuk diekspor",
        "Ubah filter periode untuk memilih transaksi."
      );
      return;
    }

    setExportingType(type);
    try {
      const payload = {
        businessName,
        periodLabel: range.label,
        startDate: range.startDate,
        endDate: range.endDate,
        summary,
        transactions: filteredTransactions,
      };

      if (type === "csv") {
        exportTransactionsToCSV(payload);
      } else if (type === "xlsx") {
        await exportTransactionsToExcel(payload);
      } else {
        await exportTransactionsToPDF(payload);
      }

      toast.success(
        `Ekspor ${type.toUpperCase()} berhasil`,
        `${filteredTransactions.length} transaksi diekspor sesuai filter.`
      );
    } catch (err) {
      console.error(err);
      toast.error(
        `Gagal mengekspor ${type.toUpperCase()}`,
        "Periksa browser Anda dan coba lagi."
      );
    } finally {
      setExportingType(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Export Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#172B4D]">
            Laporan Pendapatan
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Analisis arus pendapatan berdasarkan periode, mata kuliah, jenis layanan, serta ekspor laporan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exportingType !== null}
            onClick={() => handleExport("xlsx")}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#172B4D] hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            {exportingType === "xlsx" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#16845B]" />
            )}
            Ekspor Excel (.xlsx)
          </button>

          <button
            type="button"
            disabled={exportingType !== null}
            onClick={() => handleExport("csv")}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#172B4D] hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            {exportingType === "csv" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5 text-slate-600" />
            )}
            Ekspor CSV
          </button>

          <button
            type="button"
            disabled={exportingType !== null}
            onClick={() => handleExport("pdf")}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#172B4D] px-3.5 text-xs font-medium text-white hover:bg-[#10203b] disabled:opacity-50 transition-colors"
          >
            {exportingType === "pdf" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5" />
            )}
            Ekspor PDF
          </button>
        </div>
      </div>

      {/* Period Filters */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_3px_rgba(23,43,77,0.03)] space-y-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { value: "today", label: "Hari Ini" },
                { value: "week", label: "Minggu Ini" },
                { value: "month", label: "Bulan Ini" },
                { value: "year", label: "Tahun Ini" },
                { value: "custom", label: "Custom Range" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPeriod(opt.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  period === opt.value
                    ? "bg-[#172B4D] text-white"
                    : "border border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <CalendarRange className="h-3.5 w-3.5 text-[#16845B]" />
            <span>
              Periode aktif:{" "}
              <strong className="text-[#172B4D]">
                {range.startDate ? formatDateShort(range.startDate) : "Awal"} –{" "}
                {range.endDate ? formatDateShort(range.endDate) : "Sekarang"}
              </strong>
            </span>
          </div>
        </div>

        {period === "custom" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 max-w-md gap-3 border-t border-[#E5E7EB] pt-3">
            <div className="space-y-1">
              <label
                htmlFor="report-start"
                className="block text-[11px] font-medium text-slate-500"
              >
                Tanggal Mulai
              </label>
              <input
                id="report-start"
                type="date"
                value={customStart}
                onChange={(e) => setCustomStartOverride(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs text-[#172B4D]"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="report-end"
                className="block text-[11px] font-medium text-slate-500"
              >
                Tanggal Akhir
              </label>
              <input
                id="report-end"
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEndOverride(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs text-[#172B4D]"
              />
            </div>
          </div>
        ) : null}
      </section>

      {/* 5 Financial Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Pendapatan</span>
            <Wallet className="h-4 w-4 text-[#16845B]" />
          </div>
          <p className="mt-2 text-xl font-semibold tabular-nums text-[#172B4D]">
            {formatIDR(summary.totalRevenue)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Sudah Dibayar</span>
            <CheckCircle2 className="h-4 w-4 text-[#16845B]" />
          </div>
          <p className="mt-2 text-xl font-semibold tabular-nums text-[#16845B]">
            {formatIDR(summary.paidRevenue)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Belum Dibayar</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-xl font-semibold tabular-nums text-amber-700">
            {formatIDR(summary.unpaidRevenue)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Jumlah Transaksi</span>
            <ReceiptText className="h-4 w-4 text-[#172B4D]" />
          </div>
          <p className="mt-2 text-xl font-semibold tabular-nums text-[#172B4D]">
            {formatNumber(summary.totalOrders)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Rata-rata / Transaksi</span>
            <Calculator className="h-4 w-4 text-[#172B4D]" />
          </div>
          <p className="mt-2 text-xl font-semibold tabular-nums text-[#172B4D]">
            {formatIDR(summary.averageRevenue)}
          </p>
        </div>
      </section>

      {/* Daily & Monthly Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#172B4D]">
            Pendapatan Harian
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Distribusi pendapatan per tanggal pada periode terpilih
          </p>
          <RevenueChart
            data={dailySeries}
            height={230}
            emptyMessage="Tidak ada pendapatan harian pada periode ini."
          />
        </section>

        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#172B4D]">
            Pendapatan Bulanan
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Rekapitulasi pendapatan per bulan dari transaksi terpilih
          </p>
          <RevenueChart
            data={monthlySeries}
            height={230}
            emptyMessage="Tidak ada pendapatan bulanan pada periode ini."
          />
        </section>
      </div>

      {/* Breakdown by Subject & Service Type */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#172B4D]">
            Pendapatan Berdasarkan Mata Kuliah
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Kontribusi mata kuliah teratas pada periode terpilih
          </p>
          <HorizontalBreakdownChart
            items={subjectBreakdown}
            accentColor="navy"
            emptyText="Belum ada transaksi mata kuliah pada periode ini."
          />
        </section>

        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#172B4D]">
            Pendapatan Berdasarkan Jenis Layanan
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Performa kategori layanan pada periode terpilih
          </p>
          <HorizontalBreakdownChart
            items={serviceBreakdown}
            accentColor="emerald"
            emptyText="Belum ada transaksi layanan pada periode ini."
          />
        </section>
      </div>

      {/* Preview Table of Filtered Transactions */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-[#172B4D]">
              Rincian Transaksi Periode Terpilih
            </h2>
            <p className="text-xs text-slate-500">
              Data ini sama persis dengan file Excel, CSV, dan PDF yang akan diekspor.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {formatNumber(filteredTransactions.length)} baris
          </span>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={ReceiptText}
              title="Belum ada transaksi pada periode ini"
              description="Pilih rentang tanggal lain untuk menampilkan dan mengekspor laporan."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">No. Trx</th>
                  <th className="px-4 py-3">Mata Kuliah</th>
                  <th className="px-4 py-3">Layanan</th>
                  <th className="px-4 py-3">Detail</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                  <th className="px-4 py-3">Pengerjaan</th>
                  <th className="px-4 py-3">Pembayaran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredTransactions.map((trx) => (
                  <tr key={trx.id} className="hover:bg-[#F7F8FA]/70">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateShort(trx.transaction_date)}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-500 whitespace-nowrap">
                      {trx.transaction_number}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#172B4D] max-w-[180px] truncate">
                      {trx.subject?.name ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {trx.service_type?.name ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 max-w-[200px] truncate">
                      {trx.description}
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
