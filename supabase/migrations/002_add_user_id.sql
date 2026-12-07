-- =============================================================================
-- Add user_id columns for multi-tenant data isolation
-- =============================================================================

-- Add user_id to subjects
ALTER TABLE public.subjects 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id to service_types
ALTER TABLE public.service_types 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id to transactions
ALTER TABLE public.transactions 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id to business_settings
ALTER TABLE public.business_settings 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Create indexes for user_id
CREATE INDEX IF NOT EXISTS idx_subjects_user_id ON public.subjects (user_id);
CREATE INDEX IF NOT EXISTS idx_service_types_user_id ON public.service_types (user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions (user_id);
CREATE INDEX IF NOT EXISTS idx_business_settings_user_id ON public.business_settings (user_id);

-- Make user_id NOT NULL after migration (commented out for safety - run separately after data migration)
-- ALTER TABLE public.subjects ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE public.service_types ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE public.transactions ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE public.business_settings ALTER COLUMN user_id SET NOT NULL;
