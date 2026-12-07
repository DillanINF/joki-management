import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi")
    .email("Format email tidak valid"),
  password: z
    .string()
    .min(6, "Password minimal 6 karakter")
    .max(128, "Password terlalu panjang"),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi")
    .email("Format email tidak valid"),
});

export const updatePasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password baru minimal 8 karakter")
      .max(128, "Password terlalu panjang"),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirmPassword"],
  });

export const subjectSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Kode mata kuliah minimal 2 karakter")
    .max(32, "Kode mata kuliah maksimal 32 karakter")
    .transform((v) => v.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(2, "Nama mata kuliah minimal 2 karakter")
    .max(160, "Nama mata kuliah maksimal 160 karakter"),
});

export const serviceTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama jenis layanan minimal 2 karakter")
    .max(120, "Nama jenis layanan maksimal 120 karakter"),
  description: z
    .string()
    .trim()
    .max(500, "Deskripsi maksimal 500 karakter")
    .optional()
    .default(""),
});

export const transactionSchema = z.object({
  transaction_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  subject_id: z.string().uuid("Mata kuliah wajib dipilih"),
  service_type_id: z.string().uuid("Jenis layanan wajib dipilih"),
  description: z
    .string()
    .trim()
    .min(3, "Detail pesanan minimal 3 karakter")
    .max(255, "Detail pesanan maksimal 255 karakter"),
  amount: z.coerce
    .number({
      error: "Nominal pendapatan harus berupa angka",
    })
    .int("Nominal harus berupa bilangan bulat Rupiah")
    .min(0, "Nominal tidak boleh negatif")
    .max(1_000_000_000, "Nominal melebihi batas maksimum"),
  work_status: z.enum([
    "menunggu",
    "sedang_dikerjakan",
    "selesai",
    "dibatalkan",
  ]),
  payment_status: z.enum(["belum_dibayar", "sudah_dibayar"]),
  notes: z
    .string()
    .trim()
    .max(1000, "Catatan maksimal 1000 karakter")
    .optional()
    .default(""),
});

export const businessSettingsSchema = z.object({
  owner_name: z
    .string()
    .trim()
    .min(2, "Nama pemilik minimal 2 karakter")
    .max(120, "Nama pemilik maksimal 120 karakter"),
  business_name: z
    .string()
    .trim()
    .min(2, "Nama bisnis minimal 2 karakter")
    .max(120, "Nama bisnis maksimal 120 karakter"),
  business_tagline: z
    .string()
    .trim()
    .max(200, "Tagline maksimal 200 karakter")
    .optional()
    .default(""),
  contact_email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .or(z.literal(""))
    .optional()
    .default(""),
  contact_phone: z
    .string()
    .trim()
    .max(40, "Nomor telepon maksimal 40 karakter")
    .optional()
    .default(""),
  default_notes: z
    .string()
    .trim()
    .max(500, "Catatan default maksimal 500 karakter")
    .optional()
    .default(""),
  profile_picture_url: z
    .string()
    .optional()
    .nullable()
    .default(null),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SubjectInput = z.infer<typeof subjectSchema>;
export type ServiceTypeInput = z.infer<typeof serviceTypeSchema>;
export type TransactionInput = z.infer<typeof transactionSchema>;
export type BusinessSettingsInput = z.infer<typeof businessSettingsSchema>;
