"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Plus,
  ReceiptText,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { RevenueChart } from "@/components/charts/RevenueChart";
import { TransactionDetailModal } from "@/components/transactions/TransactionDetailModal";
import { TransactionFormModal } from "@/components/transactions/TransactionFormModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { PaymentStatusBadge } from "@/components/ui/StatusBadge";
import {
  buildRevenueSeries,
  calculateSummary,
  type ChartRange,
} from "@/lib/analytics";
import {
  formatDateLong,
  formatDateShort,
  formatIDR,
  formatNumber,
  getTimeBasedGreeting,
} from "@/lib/format";
import { useClientNow } from "@/lib/useClientNow";
import type {
  BusinessSettings,
  ServiceType,
  Subject,
  SubjectWithStats,
  TransactionWithRelations,
} from "@/types/database";

interface DashboardClientProps {
  transactions: TransactionWithRelations[];
  subjects: Subject[];
  serviceTypes: ServiceType[];
  subjectStats: SubjectWithStats[];
  settings: BusinessSettings;
}

export function DashboardClient({
  transactions,
  subjects,
  serviceTypes,
  subjectStats,
  settings,
}: DashboardClientProps) {
  const [chartRange, setChartRange] = useState<ChartRange>("7d");
  const [formOpen, setFormOpen] = useState(false);
  const [editingTrx, setEditingTrx] =
    useState<TransactionWithRelations | null>(null);
  const [detailTrx, setDetailTrx] =
    useState<TransactionWithRelations | null>(null);

  const nowDate = useClientNow();

  const greeting = nowDate
    ? getTimeBasedGreeting(nowDate.getHours())
    : "Selamat datang";
  const formattedToday = nowDate ? formatDateLong(nowDate) : "";

  const summary = useMemo(
    () => calculateSummary(transactions),
    [transactions]
  );

  const chartData = useMemo(
  () =>
    nowDate
      ? buildRevenueSeries(transactions, chartRange, nowDate)
      : [],
  [transactions, chartRange, nowDate]
);

  const recentTransactions = useMemo(
    () => transactions.slice(0, 8),
    [transactions]
  );

  const unpaidActiveCount = useMemo(
    () =>
      transactions.filter(
        (t) =>
          t.work_status !== "dibatalkan" &&
          t.payment_status === "belum_dibayar"
      ).length,
    [transactions]
  );

  const topByOrders = useMemo(() => {
    return [...subjectStats]
      .filter((s) => s.transaction_count > 0)
      .sort((a, b) => b.transaction_count - a.transaction_count)[0] ?? null;
  }, [subjectStats]);

  const topByRevenue = useMemo(() => {
    return [...subjectStats]
      .filter((s) => s.total_revenue > 0)
      .sort((a, b) => b.total_revenue - a.total_revenue)[0] ?? null;
  }, [subjectStats]);

  const sortedCoursePerformance = useMemo(() => {
    return [...subjectStats].sort(
      (a, b) =>
        b.total_revenue - a.total_revenue ||
        b.transaction_count - a.transaction_count
    );
  }, [subjectStats]);

  const completionRate =
    summary.activeOrders > 0
      ? Math.round((summary.completedOrders / summary.activeOrders) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#16845B]">
            {greeting}, {settings.owner_name}
          </p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[#172B4D]">
            Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 min-h-4">
            {formattedToday || "Memuat tanggal hari ini..."}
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

      {/* 4 Statistics Cards */}
      <section
        aria-label="Ringkasan statistik bisnis"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(23,43,77,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total Pendapatan
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF5EF] text-[#16845B]">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-[#172B4D]">
            {formatIDR(summary.totalRevenue)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Sudah dibayar:{" "}
            <span className="font-medium text-[#16845B] tabular-nums">
              {formatIDR(summary.paidRevenue)}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(23,43,77,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Pendapatan Belum Dibayar
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-[#172B4D]">
            {formatIDR(summary.unpaidRevenue)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {formatNumber(unpaidActiveCount)} transaksi menunggu pembayaran
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(23,43,77,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total Pesanan
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[#172B4D]">
              <ReceiptText className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-[#172B4D]">
            {formatNumber(summary.totalOrders)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {formatNumber(summary.activeOrders)} aktif
            {summary.cancelledOrders > 0
              ? ` · ${summary.cancelledOrders} dibatalkan`
              : ""}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(23,43,77,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Pesanan Selesai
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF5EF] text-[#16845B]">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-[#172B4D]">
            {formatNumber(summary.completedOrders)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Tingkat penyelesaian {completionRate}% dari pesanan aktif
          </p>
        </div>
      </section>

      {/* Revenue Chart */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(23,43,77,0.03)]">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#172B4D]">
              Grafik Pendapatan
            </h2>
            <p className="text-xs text-slate-500">
              Akumulasi nilai transaksi aktif berdasarkan tanggal pesanan
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] p-1 self-start sm:self-auto">
            {(
              [
                { value: "7d", label: "7 Hari" },
                { value: "30d", label: "30 Hari" },
                { value: "12m", label: "12 Bulan" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setChartRange(opt.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  chartRange === opt.value
                    ? "bg-white text-[#172B4D] shadow-xs"
                    : "text-slate-500 hover:text-[#172B4D]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <RevenueChart data={chartData} />
      </section>

      {/* Recent Transactions & Course Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Transactions */}
        <section className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(23,43,77,0.03)] flex flex-col">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#172B4D]">
                Transaksi Terbaru
              </h2>
              <p className="text-xs text-slate-500">
                Menampilkan {recentTransactions.length} transaksi terakhir
              </p>
            </div>
            <Link
              href="/transaksi"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#16845B] hover:underline"
            >
              Lihat semua
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={ReceiptText}
                title="Belum ada transaksi"
                description="Catat pesanan pertama Anda untuk mulai memantau pendapatan."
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
                  <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA]/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Mata Kuliah</th>
                    <th className="px-4 py-3">Layanan</th>
                    <th className="px-4 py-3 text-right">Nominal</th>
                    <th className="px-4 py-3">Pembayaran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {recentTransactions.map((trx) => (
                    <tr
                      key={trx.id}
                      onClick={() => setDetailTrx(trx)}
                      className="cursor-pointer hover:bg-[#F7F8FA] transition-colors"
                    >
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateShort(trx.transaction_date)}
                      </td>
                      <td className="px-4 py-3 min-w-[160px]">
                        <p className="text-xs font-medium text-[#172B4D] line-clamp-1">
                          {trx.subject?.name ?? "-"}
                        </p>
                        <p className="text-[11px] text-slate-400 line-clamp-1">
                          {trx.description}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {trx.service_type?.name ?? "-"}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums text-[#172B4D] whitespace-nowrap">
                        {formatIDR(trx.amount)}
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

        {/* Course Performance */}
        <section className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(23,43,77,0.03)] flex flex-col">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#172B4D]">
                Performa Mata Kuliah
              </h2>
              <p className="text-xs text-slate-500">
                Ringkasan pesanan &amp; pendapatan per mata kuliah
              </p>
            </div>
            <Link
              href="/mata-kuliah"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#16845B] hover:underline"
            >
              Kelola
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <TrendingUp className="h-3.5 w-3.5 text-[#172B4D]" />
                  Pesanan Terbanyak
                </div>
                {topByOrders ? (
                  <>
                    <p className="mt-1.5 text-xs font-semibold text-[#172B4D] line-clamp-1">
                      {topByOrders.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#16845B] font-medium">
                      {formatNumber(topByOrders.transaction_count)} transaksi
                    </p>
                  </>
                ) : (
                  <p className="mt-1.5 text-xs text-slate-400">Belum ada data</p>
                )}
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#EAF5EF]/60 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#16845B]">
                  <Award className="h-3.5 w-3.5" />
                  Pendapatan Tertinggi
                </div>
                {topByRevenue ? (
                  <>
                    <p className="mt-1.5 text-xs font-semibold text-[#172B4D] line-clamp-1">
                      {topByRevenue.name}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-[#16845B]">
                      {formatIDR(topByRevenue.total_revenue)}
                    </p>
                  </>
                ) : (
                  <p className="mt-1.5 text-xs text-slate-400">Belum ada data</p>
                )}
              </div>
            </div>

            <div className="divide-y divide-[#E5E7EB] border-t border-[#E5E7EB]">
              {sortedCoursePerformance.slice(0, 8).map((course) => (
                <Link
                  key={course.id}
                  href={`/mata-kuliah/${course.id}`}
                  className="flex items-center justify-between gap-3 py-2.5 hover:bg-[#F7F8FA] -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#172B4D]">
                      {course.name}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400">
                      {course.code}
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-xs font-semibold text-[#172B4D]">
                      {formatIDR(course.total_revenue)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {formatNumber(course.transaction_count)} transaksi
                    </p>
                  </div>
                </Link>
              ))}
              {sortedCoursePerformance.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Belum ada mata kuliah terdaftar.
                </p>
              ) : null}
            </div>
          </div>
        </section>
      </div>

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
        defaultNotes={settings.default_notes ?? ""}
      />

      <TransactionDetailModal
        transaction={detailTrx}
        onClose={() => setDetailTrx(null)}
        onEdit={(trx) => {
          setEditingTrx(trx);
          setFormOpen(true);
        }}
      />
    </div>
  );
}
