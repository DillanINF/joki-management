-- =============================================================================
-- JOKI MANAGEMENT — Initial Seed Data (Subjects, Service Types, Settings)
-- Safe to run multiple times (ON CONFLICT DO NOTHING)
-- =============================================================================

-- Initial Subjects (Mata Kuliah)
INSERT INTO public.subjects (code, name)
VALUES
  ('26PAM0010', 'Basic English for International Communication'),
  ('26PAM0007', 'Kewarganegaraan'),
  ('26SMJ0001', 'Akuntansi Dasar'),
  ('26PAM0008', 'Bahasa Indonesia'),
  ('26SMJ0002', 'Literasi Digital Bisnis'),
  ('26FEB0021', 'Economics'),
  ('26FEB0011', 'Principles of Management and Business'),
  ('26FEB0031', 'Matematika Ekonomi dan Bisnis')
ON CONFLICT (code) DO NOTHING;

-- Initial Service Types (Jenis Layanan)
INSERT INTO public.service_types (name, description)
VALUES
  ('Makalah', 'Penyusunan makalah akademik terstruktur beserta daftar pustaka'),
  ('PPT / Presentasi', 'Pembuatan slide presentasi profesional dan ringkas'),
  ('KTI / Karya Tulis Ilmiah', 'Penulisan karya tulis ilmiah sesuai kaidah akademik'),
  ('Proposal', 'Penyusunan proposal penelitian, kegiatan, atau bisnis'),
  ('Jurnal / Artikel', 'Penulisan atau penyuntingan artikel dan jurnal ilmiah'),
  ('Rangkuman', 'Ringkasan materi perkuliahan, buku, atau jurnal'),
  ('Tugas Individu', 'Pengerjaan tugas harian atau mingguan individu'),
  ('Tugas Kelompok', 'Pengerjaan proyek atau makalah tugas kelompok'),
  ('Laporan', 'Penyusunan laporan praktikum, observasi, atau analisis'),
  ('Revisi / Editing', 'Perbaikan, parafrase, dan penyuntingan dokumen tugas'),
  ('Lainnya', 'Layanan pengerjaan tugas akademik lainnya')
ON CONFLICT (name) DO NOTHING;

-- Initial Business Settings row (singleton)
INSERT INTO public.business_settings (owner_name, business_name, business_tagline)
SELECT
  'Pemilik Bisnis',
  'JOKI MANAGEMENT',
  'Personal Academic Service & Revenue Management'
WHERE NOT EXISTS (SELECT 1 FROM public.business_settings);
