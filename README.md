# JOKI MANAGEMENT

Personal Business & Revenue Management Website untuk mencatat, mengelola, dan memantau transaksi jasa pengerjaan tugas akademik secara terintegrasi melalui browser (desktop & mobile) dengan database cloud Supabase PostgreSQL.

## Fitur Utama

- **Autentikasi Privat Pemilik (Supabase Auth)**: Login email & password, reset password via email, session persistence, protected routes via Next.js `proxy.ts`, tanpa registrasi publik.
- **Dashboard Real-Time**: Sapaan berdasarkan waktu, 4 kartu statistik (Total Pendapatan, Belum Dibayar, Total Pesanan, Pesanan Selesai), grafik pendapatan interaktif (7 hari, 30 hari, 12 bulan), transaksi terbaru, dan performa mata kuliah.
- **Manajemen Transaksi Joki**: Satu mata kuliah dapat memiliki banyak transaksi. Mendukung tambah, edit, hapus, detail, quick status update, pencarian, filter tanggal, filter mata kuliah, filter layanan, filter status, sorting, dan pagination.
- **Manajemen Mata Kuliah & Jenis Layanan**: CRUD lengkap beserta jumlah transaksi, total pendapatan, halaman detail mata kuliah (`/mata-kuliah/[id]`), serta fitur arsip untuk menjaga integritas transaksi historis.
- **Laporan Pendapatan & Ekspor**: Filter periode (Hari ini, Minggu ini, Bulan ini, Tahun ini, Custom Date Range), grafik harian/bulanan, breakdown per mata kuliah & layanan, serta ekspor ke **Excel (`.xlsx`)**, **CSV (`.csv`)**, dan **PDF (`.pdf`)** sesuai filter aktif.
- **Keamanan & Sinkronisasi Cloud**: Row Level Security (RLS) pada seluruh tabel Supabase (`anon` diblokir total), validasi Zod di server, dan sinkronisasi lintas perangkat (laptop & HP).

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4, Lucide React
- **Backend & Database**: Next.js Server Actions, Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`)
- **Validasi & Ekspor**: Zod, ExcelJS, jsPDF & jspdf-autotable

## Setup Lokal

1. **Instal dependency**
   ```bash
   npm install
   ```

2. **Siapkan Project Supabase**
   - Buat project baru di [Supabase](https://supabase.com).
   - Buka **SQL Editor** dan jalankan:
     1. [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql)
     2. [`supabase/seed.sql`](./supabase/seed.sql)
   - Buka **Authentication → Providers → Email** dan **nonaktifkan** *"Allow new users to sign up"* agar tidak ada registrasi publik.
   - Buka **Authentication → Users → Add user** dan buat akun pemilik (email & password).
   - Buka **Authentication → URL Configuration**:
     - Site URL: `http://localhost:3000` (atau domain Vercel Anda saat produksi).
     - Redirect URLs: tambahkan `http://localhost:3000/auth/callback` dan `https://<domain-vercel-anda>/auth/callback`.

3. **Konfigurasi Environment Variables**
   Salin `.env.example` menjadi `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Isi dengan nilai dari **Supabase → Project Settings → API**:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ALLOWED_OWNER_EMAIL=email-pemilik@domain.com
   ```
   > Jangan pernah mengunggah `.env.local` atau `service_role` key ke GitHub.

4. **Jalankan Development Server**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser.

## Deployment (GitHub + Vercel)

Panduan lengkap konfigurasi Supabase, keamanan RLS, dan deployment ke Vercel tersedia di [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md).
