# Panduan Konfigurasi & Deployment — JOKI MANAGEMENT

## 1. Konfigurasi Database Supabase

1. Masuk ke [Supabase Dashboard](https://supabase.com/dashboard) dan buat project baru.
2. Masuk ke menu **SQL Editor** → **New Query**.
3. Jalankan seluruh isi file `supabase/migrations/001_initial_schema.sql`. Script ini akan membuat:
   - Tabel `subjects` (mata kuliah)
   - Tabel `service_types` (jenis layanan)
   - Tabel `transactions` (transaksi dengan `ON DELETE RESTRICT` agar riwayat tidak pernah terhapus)
   - Tabel `business_settings` (profil pemilik & pengaturan)
   - Sequence `transaction_number_seq` & trigger penomoran otomatis (`JM-YYYYMM-XXXX`)
   - Row Level Security (RLS) aktif di seluruh tabel dan pencabutan seluruh izin dari role `anon`.
4. Jalankan seluruh isi file `supabase/seed.sql` untuk memasukkan 8 mata kuliah awal dan 11 jenis layanan awal.

## 2. Konfigurasi Supabase Auth (Privat Pemilik)

1. Buka **Authentication → Sign In / Providers → Email**.
2. **Matikan** opsi *Allow new users to sign up* (atau pastikan hanya 1 user yang terdaftar dan isi `ALLOWED_OWNER_EMAIL` di environment variables).
3. Buka **Authentication → Users → Add User → Create New User** untuk membuat akun pemilik.
4. Buka **Authentication → URL Configuration**:
   - **Site URL**: `https://<domain-vercel-anda>`
   - **Redirect URLs**:
     - `http://localhost:3000/auth/callback`
     - `https://<domain-vercel-anda>/auth/callback`

## 3. Verifikasi Keamanan RLS

Untuk memastikan data tidak dapat diakses tanpa login:
- Role `anon` telah dicabut hak aksesnya (`REVOKE ALL ON TABLE ... FROM anon, public`).
- Setiap policy hanya mengizinkan `authenticated` dengan `auth.uid() IS NOT NULL`.
- Seluruh Server Actions dan halaman memanggil `requireOwner()` / `requireOwnerForAction()` yang memvalidasi token via `supabase.auth.getUser()` (dan memeriksa `ALLOWED_OWNER_EMAIL` jika disetel).
- Tidak ada `service_role` key yang digunakan di kode frontend maupun repository.

## 4. Push ke GitHub & Deploy ke Vercel

1. Pastikan file `.env.local` tidak masuk Git (sudah di-ignore oleh `.gitignore` melalui `.env*`).
2. Push repository ke GitHub:
   ```bash
   git add .
   git commit -m "Initial build JOKI MANAGEMENT"
   git branch -M main
   git remote add origin https://github.com/<username>/joki-management.git
   git push -u origin main
   ```
3. Buka [Vercel Dashboard](https://vercel.com), pilih **Add New → Project**, dan impor repository GitHub `joki-management`.
4. Pada bagian **Environment Variables**, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `ALLOWED_OWNER_EMAIL` (opsional, disarankan diisi email pemilik)
5. Klik **Deploy**. Setelah selesai, perbarui **Site URL** dan **Redirect URLs** di Supabase Authentication dengan URL produksi Vercel Anda.
