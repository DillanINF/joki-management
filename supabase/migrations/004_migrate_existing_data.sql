-- =============================================================================
-- Migrate existing data to current user
-- This assigns all records with NULL user_id to the first authenticated user
-- =============================================================================

-- NOTE: This migration should be run after the application has been deployed
-- and at least one user has logged in. The user_id will need to be manually
-- substituted below before running this migration.

-- Get the first authenticated user ID (run this in Supabase SQL Editor to find your user_id):
-- SELECT id FROM auth.users LIMIT 1;

-- Replace 'YOUR_USER_ID_HERE' with the actual user ID from auth.users
DO $$
DECLARE
    target_user_id uuid := 'b6e54f93-b7a4-424b-8a27-7f0135814725'; -- <-- REPLACE THIS
BEGIN
    -- Update subjects
    UPDATE public.subjects
    SET user_id = target_user_id
    WHERE user_id IS NULL;

    -- Update service_types
    UPDATE public.service_types
    SET user_id = target_user_id
    WHERE user_id IS NULL;

    -- Update transactions
    UPDATE public.transactions
    SET user_id = target_user_id
    WHERE user_id IS NULL;

    -- Update business_settings
    UPDATE public.business_settings
    SET user_id = target_user_id
    WHERE user_id IS NULL;

    RAISE NOTICE 'Existing data migrated to user: %', target_user_id;
END $$;

-- After migration, make user_id NOT NULL (uncomment and run separately)
-- ALTER TABLE public.subjects ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE public.service_types ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE public.transactions ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE public.business_settings ALTER COLUMN user_id SET NOT NULL;
