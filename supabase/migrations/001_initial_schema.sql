-- =============================================================================
-- JOKI MANAGEMENT — Initial Database Schema & Row Level Security (RLS)
-- Target: Supabase PostgreSQL
-- =============================================================================

-- Enable pgcrypto if not already enabled (for gen_random_uuid)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Helper function: auto-update updated_at column
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. Table: subjects (Mata Kuliah)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code varchar(32) NOT NULL UNIQUE,
  name varchar(160) NOT NULL,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT subjects_code_not_blank CHECK (char_length(trim(code)) > 0),
  CONSTRAINT subjects_name_not_blank CHECK (char_length(trim(name)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_subjects_name ON public.subjects (name);
CREATE INDEX IF NOT EXISTS idx_subjects_is_archived ON public.subjects (is_archived);

DROP TRIGGER IF EXISTS trg_subjects_updated_at ON public.subjects;
CREATE TRIGGER trg_subjects_updated_at
  BEFORE UPDATE ON public.subjects
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Table: service_types (Jenis Layanan)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(120) NOT NULL UNIQUE,
  description text DEFAULT '',
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT service_types_name_not_blank CHECK (char_length(trim(name)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_service_types_name ON public.service_types (name);
CREATE INDEX IF NOT EXISTS idx_service_types_is_archived ON public.service_types (is_archived);

DROP TRIGGER IF EXISTS trg_service_types_updated_at ON public.service_types;
CREATE TRIGGER trg_service_types_updated_at
  BEFORE UPDATE ON public.service_types
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Table: transactions (Transaksi Joki)
--    One subject -> many transactions
--    One service_type -> many transactions
--    ON DELETE RESTRICT preserves historical financial records
-- -----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.transaction_number_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_number varchar(32) NOT NULL UNIQUE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  service_type_id uuid NOT NULL REFERENCES public.service_types(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  transaction_date date NOT NULL DEFAULT CURRENT_DATE,
  description varchar(255) NOT NULL,
  amount numeric(14, 0) NOT NULL CHECK (amount >= 0),
  work_status varchar(32) NOT NULL DEFAULT 'menunggu'
    CHECK (work_status IN ('menunggu', 'sedang_dikerjakan', 'selesai', 'dibatalkan')),
  payment_status varchar(32) NOT NULL DEFAULT 'belum_dibayar'
    CHECK (payment_status IN ('belum_dibayar', 'sudah_dibayar')),
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT transactions_description_not_blank CHECK (char_length(trim(description)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions (transaction_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_subject_id ON public.transactions (subject_id);
CREATE INDEX IF NOT EXISTS idx_transactions_service_type_id ON public.transactions (service_type_id);
CREATE INDEX IF NOT EXISTS idx_transactions_work_status ON public.transactions (work_status);
CREATE INDEX IF NOT EXISTS idx_transactions_payment_status ON public.transactions (payment_status);

CREATE OR REPLACE FUNCTION public.generate_transaction_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  seq_val bigint;
  date_part text;
BEGIN
  IF NEW.transaction_number IS NULL OR char_length(trim(NEW.transaction_number)) = 0 THEN
    seq_val := nextval('public.transaction_number_seq');
    date_part := to_char(COALESCE(NEW.transaction_date, CURRENT_DATE), 'YYYYMM');
    NEW.transaction_number := 'JM-' || date_part || '-' || lpad(seq_val::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_transactions_number ON public.transactions;
CREATE TRIGGER trg_transactions_number
  BEFORE INSERT ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_transaction_number();

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Table: business_settings (Pengaturan Bisnis Pemilik)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.business_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_name varchar(120) NOT NULL DEFAULT 'Pemilik Bisnis',
  business_name varchar(120) NOT NULL DEFAULT 'JOKI MANAGEMENT',
  business_tagline varchar(200) NOT NULL DEFAULT 'Personal Academic Service & Revenue Management',
  contact_email varchar(160) DEFAULT '',
  contact_phone varchar(40) DEFAULT '',
  default_notes text DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_business_settings_updated_at ON public.business_settings;
CREATE TRIGGER trg_business_settings_updated_at
  BEFORE UPDATE ON public.business_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Row Level Security (RLS) & Strict Privilege Separation
--    Only authenticated owner account may access data; anon has ZERO access.
-- -----------------------------------------------------------------------------
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.subjects FROM anon, public;
REVOKE ALL ON TABLE public.service_types FROM anon, public;
REVOKE ALL ON TABLE public.transactions FROM anon, public;
REVOKE ALL ON TABLE public.business_settings FROM anon, public;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.subjects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.service_types TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.business_settings TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.transaction_number_seq TO authenticated;

-- Subjects policies
DROP POLICY IF EXISTS "Authenticated owner can select subjects" ON public.subjects;
CREATE POLICY "Authenticated owner can select subjects"
  ON public.subjects FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can insert subjects" ON public.subjects;
CREATE POLICY "Authenticated owner can insert subjects"
  ON public.subjects FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can update subjects" ON public.subjects;
CREATE POLICY "Authenticated owner can update subjects"
  ON public.subjects FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can delete subjects" ON public.subjects;
CREATE POLICY "Authenticated owner can delete subjects"
  ON public.subjects FOR DELETE TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Service types policies
DROP POLICY IF EXISTS "Authenticated owner can select service_types" ON public.service_types;
CREATE POLICY "Authenticated owner can select service_types"
  ON public.service_types FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can insert service_types" ON public.service_types;
CREATE POLICY "Authenticated owner can insert service_types"
  ON public.service_types FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can update service_types" ON public.service_types;
CREATE POLICY "Authenticated owner can update service_types"
  ON public.service_types FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can delete service_types" ON public.service_types;
CREATE POLICY "Authenticated owner can delete service_types"
  ON public.service_types FOR DELETE TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Transactions policies
DROP POLICY IF EXISTS "Authenticated owner can select transactions" ON public.transactions;
CREATE POLICY "Authenticated owner can select transactions"
  ON public.transactions FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can insert transactions" ON public.transactions;
CREATE POLICY "Authenticated owner can insert transactions"
  ON public.transactions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can update transactions" ON public.transactions;
CREATE POLICY "Authenticated owner can update transactions"
  ON public.transactions FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can delete transactions" ON public.transactions;
CREATE POLICY "Authenticated owner can delete transactions"
  ON public.transactions FOR DELETE TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Business settings policies
DROP POLICY IF EXISTS "Authenticated owner can select business_settings" ON public.business_settings;
CREATE POLICY "Authenticated owner can select business_settings"
  ON public.business_settings FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can insert business_settings" ON public.business_settings;
CREATE POLICY "Authenticated owner can insert business_settings"
  ON public.business_settings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can update business_settings" ON public.business_settings;
CREATE POLICY "Authenticated owner can update business_settings"
  ON public.business_settings FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated owner can delete business_settings" ON public.business_settings;
CREATE POLICY "Authenticated owner can delete business_settings"
  ON public.business_settings FOR DELETE TO authenticated
  USING (auth.uid() IS NOT NULL);
