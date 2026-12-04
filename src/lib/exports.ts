"use client";

import type { DashboardSummary } from "@/lib/analytics";
import { getPaymentStatusMeta, getWorkStatusMeta } from "@/lib/constants";
import { formatDateShort, formatIDR } from "@/lib/format";
import type { TransactionWithRelations } from "@/types/database";

export interface ExportReportPayload {
  businessName: string;
  periodLabel: string;
  startDate: string;
  endDate: string;
  summary: DashboardSummary;
  transactions: TransactionWithRelations[];
}

function buildFileSlug(periodLabel: string, startDate: string, endDate: string) {
  const safeLabel = periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const rangePart =
    startDate || endDate ? `_${startDate || "awal"}_${endDate || "akhir"}` : "";
  return `laporan-joki-management_${safeLabel}${rangePart}`;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsToCSV(payload: ExportReportPayload) {
  const headers = [
    "No",
    "Nomor Transaksi",
    "Tanggal",
    "Kode Mata Kuliah",
    "Mata Kuliah",
    "Jenis Layanan",
    "Detail Pesanan",
    "Nominal (IDR)",
    "Status Pengerjaan",
    "Status Pembayaran",
    "Catatan",
  ];

  const rows = payload.transactions.map((trx, idx) => [
    idx + 1,
    trx.transaction_number,
    trx.transaction_date.slice(0, 10),
    trx.subject?.code ?? "-",
    trx.subject?.name ?? "-",
    trx.service_type?.name ?? "-",
    trx.description,
    trx.amount,
    getWorkStatusMeta(trx.work_status).label,
    getPaymentStatusMeta(trx.payment_status).label,
    trx.notes ?? "",
  ]);

  const summaryRows = [
    [],
    ["RINGKASAN LAPORAN", payload.businessName],
    ["Periode", `${payload.periodLabel} (${payload.startDate || "-"} s/d ${payload.endDate || "-"})`],
    ["Total Pendapatan", payload.summary.totalRevenue],
    ["Pendapatan Sudah Dibayar", payload.summary.paidRevenue],
    ["Pendapatan Belum Dibayar", payload.summary.unpaidRevenue],
    ["Jumlah Transaksi", payload.summary.totalOrders],
    ["Rata-rata per Transaksi", payload.summary.averageRevenue],
  ];

  const csvContent =
    "\uFEFF" +
    [headers, ...rows, ...summaryRows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const filename = `${buildFileSlug(
    payload.periodLabel,
    payload.startDate,
    payload.endDate
  )}.csv`;
  triggerBlobDownload(blob, filename);
}

export async function exportTransactionsToExcel(payload: ExportReportPayload) {
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = payload.businessName;
  workbook.created = new Date();

  // Sheet 1: Ringkasan
  const summarySheet = workbook.addWorksheet("Ringkasan Keuangan");
  summarySheet.columns = [
    { header: "Keterangan", key: "label", width: 32 },
    { header: "Nilai", key: "value", width: 36 },
  ];

  summarySheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  summarySheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF172B4D" },
  };

  summarySheet.addRows([
    { label: "Bisnis", value: payload.businessName },
    { label: "Periode Laporan", value: payload.periodLabel },
    {
      label: "Rentang Tanggal",
      value: `${payload.startDate || "Awal"} s/d ${payload.endDate || "Sekarang"}`,
    },
    { label: "Total Pendapatan", value: payload.summary.totalRevenue },
    { label: "Pendapatan Sudah Dibayar", value: payload.summary.paidRevenue },
    { label: "Pendapatan Belum Dibayar", value: payload.summary.unpaidRevenue },
    { label: "Jumlah Transaksi", value: payload.summary.totalOrders },
    { label: "Pesanan Selesai", value: payload.summary.completedOrders },
    { label: "Rata-rata per Transaksi", value: payload.summary.averageRevenue },
  ]);

  [4, 5, 6, 9].forEach((rowNum) => {
    const cell = summarySheet.getCell(`B${rowNum}`);
    cell.numFmt = '"Rp"#,##0';
  });

  // Sheet 2: Detail Transaksi
  const detailSheet = workbook.addWorksheet("Detail Transaksi");
  detailSheet.columns = [
    { header: "No", key: "no", width: 6 },
    { header: "No. Transaksi", key: "trxNo", width: 18 },
    { header: "Tanggal", key: "date", width: 14 },
    { header: "Kode MK", key: "code", width: 14 },
    { header: "Mata Kuliah", key: "subject", width: 34 },
    { header: "Jenis Layanan", key: "service", width: 22 },
    { header: "Detail Pesanan", key: "desc", width: 36 },
    { header: "Nominal", key: "amount", width: 16 },
    { header: "Status Pengerjaan", key: "workStatus", width: 18 },
    { header: "Status Pembayaran", key: "paymentStatus", width: 18 },
    { header: "Catatan", key: "notes", width: 28 },
  ];

  const headerRow = detailSheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF172B4D" },
  };

  payload.transactions.forEach((trx, idx) => {
    const row = detailSheet.addRow({
      no: idx + 1,
      trxNo: trx.transaction_number,
      date: trx.transaction_date.slice(0, 10),
      code: trx.subject?.code ?? "-",
      subject: trx.subject?.name ?? "-",
      service: trx.service_type?.name ?? "-",
      desc: trx.description,
      amount: trx.amount,
      workStatus: getWorkStatusMeta(trx.work_status).label,
      paymentStatus: getPaymentStatusMeta(trx.payment_status).label,
      notes: trx.notes ?? "",
    });
    row.getCell("amount").numFmt = '"Rp"#,##0';
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const filename = `${buildFileSlug(
    payload.periodLabel,
    payload.startDate,
    payload.endDate
  )}.xlsx`;
  triggerBlobDownload(blob, filename);
}

export async function exportTransactionsToPDF(payload: ExportReportPayload) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  // Header
  doc.setFillColor(23, 43, 77); // #172B4D
  doc.rect(0, 0, 297, 24, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(`${payload.businessName} — Laporan Pendapatan`, 14, 11);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  const rangeText = `${payload.periodLabel} (${payload.startDate || "Awal"} s/d ${payload.endDate || "Sekarang"})`;
  doc.text(`Periode: ${rangeText}`, 14, 18);
  doc.text(
    `Dicetak: ${new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })}`,
    283,
    18,
    { align: "right" }
  );

  // Summary Table
  autoTable(doc, {
    startY: 30,
    head: [
      [
        "Total Pendapatan",
        "Sudah Dibayar",
        "Belum Dibayar",
        "Jumlah Transaksi",
        "Rata-rata / Transaksi",
      ],
    ],
    body: [
      [
        formatIDR(payload.summary.totalRevenue),
        formatIDR(payload.summary.paidRevenue),
        formatIDR(payload.summary.unpaidRevenue),
        `${payload.summary.totalOrders} (${payload.summary.completedOrders} selesai)`,
        formatIDR(payload.summary.averageRevenue),
      ],
    ],
    theme: "grid",
    headStyles: {
      fillColor: [22, 132, 91], // #16845B
      textColor: [255, 255, 255],
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 9,
      fontStyle: "bold",
      textColor: [23, 43, 77],
    },
    margin: { left: 14, right: 14 },
  });

  // Transactions Table
  const lastY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 52;

  autoTable(doc, {
    startY: lastY + 6,
    head: [
      [
        "No",
        "No. Trx",
        "Tanggal",
        "Mata Kuliah",
        "Layanan",
        "Detail Pesanan",
        "Nominal",
        "Pengerjaan",
        "Pembayaran",
      ],
    ],
    body: payload.transactions.map((trx, idx) => [
      String(idx + 1),
      trx.transaction_number,
      formatDateShort(trx.transaction_date),
      trx.subject ? `${trx.subject.code} - ${trx.subject.name}` : "-",
      trx.service_type?.name ?? "-",
      trx.description,
      formatIDR(trx.amount),
      getWorkStatusMeta(trx.work_status).label,
      getPaymentStatusMeta(trx.payment_status).label,
    ]),
    theme: "striped",
    headStyles: {
      fillColor: [23, 43, 77],
      textColor: [255, 255, 255],
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      0: { cellWidth: 10 },
      6: { halign: "right" },
    },
    margin: { left: 14, right: 14 },
  });

  const filename = `${buildFileSlug(
    payload.periodLabel,
    payload.startDate,
    payload.endDate
  )}.pdf`;
  doc.save(filename);
}
