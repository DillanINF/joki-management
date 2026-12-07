-- =============================================================================
-- Update RLS policies to filter by user_id (multi-tenant isolation)
-- =============================================================================

-- Subjects policies - filter by user_id
DROP POLICY IF EXISTS "Authenticated owner can select subjects" ON public.subjects;
CREATE POLICY "Authenticated owner can select subjects"
  ON public.subjects FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can insert subjects" ON public.subjects;
CREATE POLICY "Authenticated owner can insert subjects"
  ON public.subjects FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can update subjects" ON public.subjects;
CREATE POLICY "Authenticated owner can update subjects"
  ON public.subjects FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can delete subjects" ON public.subjects;
CREATE POLICY "Authenticated owner can delete subjects"
  ON public.subjects FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Service types policies - filter by user_id
DROP POLICY IF EXISTS "Authenticated owner can select service_types" ON public.service_types;
CREATE POLICY "Authenticated owner can select service_types"
  ON public.service_types FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can insert service_types" ON public.service_types;
CREATE POLICY "Authenticated owner can insert service_types"
  ON public.service_types FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can update service_types" ON public.service_types;
CREATE POLICY "Authenticated owner can update service_types"
  ON public.service_types FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can delete service_types" ON public.service_types;
CREATE POLICY "Authenticated owner can delete service_types"
  ON public.service_types FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Transactions policies - filter by user_id
DROP POLICY IF EXISTS "Authenticated owner can select transactions" ON public.transactions;
CREATE POLICY "Authenticated owner can select transactions"
  ON public.transactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can insert transactions" ON public.transactions;
CREATE POLICY "Authenticated owner can insert transactions"
  ON public.transactions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can update transactions" ON public.transactions;
CREATE POLICY "Authenticated owner can update transactions"
  ON public.transactions FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can delete transactions" ON public.transactions;
CREATE POLICY "Authenticated owner can delete transactions"
  ON public.transactions FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Business settings policies - filter by user_id
DROP POLICY IF EXISTS "Authenticated owner can select business_settings" ON public.business_settings;
CREATE POLICY "Authenticated owner can select business_settings"
  ON public.business_settings FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can insert business_settings" ON public.business_settings;
CREATE POLICY "Authenticated owner can insert business_settings"
  ON public.business_settings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can update business_settings" ON public.business_settings;
CREATE POLICY "Authenticated owner can update business_settings"
  ON public.business_settings FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated owner can delete business_settings" ON public.business_settings;
CREATE POLICY "Authenticated owner can delete business_settings"
  ON public.business_settings FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
