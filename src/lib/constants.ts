import type { PaymentStatus, WorkStatus } from "@/types/database";

export const WORK_STATUS_OPTIONS: {
  value: WorkStatus;
  label: string;
  badgeClass: string;
  dotClass: string;
}[] = [
  {
    value: "menunggu",
    label: "Menunggu",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
    dotClass: "bg-amber-500",
  },
  {
    value: "sedang_dikerjakan",
    label: "Sedang Dikerjakan",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200/80",
    dotClass: "bg-sky-500",
  },
  {
    value: "selesai",
    label: "Selesai",
    badgeClass: "bg-[#EAF5EF] text-[#16845B] border-[#16845B]/20",
    dotClass: "bg-[#16845B]",
  },
  {
    value: "dibatalkan",
    label: "Dibatalkan",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200/80",
    dotClass: "bg-rose-500",
  },
];

export const PAYMENT_STATUS_OPTIONS: {
  value: PaymentStatus;
  label: string;
  badgeClass: string;
  dotClass: string;
}[] = [
  {
    value: "belum_dibayar",
    label: "Belum Dibayar",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
    dotClass: "bg-amber-500",
  },
  {
    value: "sudah_dibayar",
    label: "Sudah Dibayar",
    badgeClass: "bg-[#EAF5EF] text-[#16845B] border-[#16845B]/20",
    dotClass: "bg-[#16845B]",
  },
];

export function getWorkStatusMeta(status: WorkStatus) {
  return (
    WORK_STATUS_OPTIONS.find((opt) => opt.value === status) ??
    WORK_STATUS_OPTIONS[0]
  );
}

export function getPaymentStatusMeta(status: PaymentStatus) {
  return (
    PAYMENT_STATUS_OPTIONS.find((opt) => opt.value === status) ??
    PAYMENT_STATUS_OPTIONS[0]
  );
}

export const INITIAL_SUBJECTS_SEED = [
  { code: "26PAM0010", name: "Basic English for International Communication" },
  { code: "26PAM0007", name: "Kewarganegaraan" },
  { code: "26SMJ0001", name: "Akuntansi Dasar" },
  { code: "26PAM0008", name: "Bahasa Indonesia" },
  { code: "26SMJ0002", name: "Literasi Digital Bisnis" },
  { code: "26FEB0021", name: "Economics" },
  { code: "26FEB0011", name: "Principles of Management and Business" },
  { code: "26FEB0031", name: "Matematika Ekonomi dan Bisnis" },
] as const;

export const INITIAL_SERVICES_SEED = [
  {
    name: "Makalah",
    description: "Penyusunan makalah akademik terstruktur beserta daftar pustaka",
  },
  {
    name: "PPT / Presentasi",
    description: "Pembuatan slide presentasi profesional dan ringkas",
  },
  {
    name: "KTI / Karya Tulis Ilmiah",
    description: "Penulisan karya tulis ilmiah sesuai kaidah akademik",
  },
  {
    name: "Proposal",
    description: "Penyusunan proposal penelitian, kegiatan, atau bisnis",
  },
  {
    name: "Jurnal / Artikel",
    description: "Penulisan atau penyuntingan artikel dan jurnal ilmiah",
  },
  {
    name: "Rangkuman",
    description: "Ringkasan materi perkuliahan, buku, atau jurnal",
  },
  {
    name: "Tugas Individu",
    description: "Pengerjaan tugas harian atau mingguan individu",
  },
  {
    name: "Tugas Kelompok",
    description: "Pengerjaan proyek atau makalah tugas kelompok",
  },
  {
    name: "Laporan",
    description: "Penyusunan laporan praktikum, observasi, atau analisis",
  },
  {
    name: "Revisi / Editing",
    description: "Perbaikan, parafrase, dan penyuntingan dokumen tugas",
  },
  {
    name: "Lainnya",
    description: "Layanan pengerjaan tugas akademik lainnya",
  },
] as const;
