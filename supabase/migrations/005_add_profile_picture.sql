-- =============================================================================
-- Add profile_picture_url column to business_settings
-- =============================================================================

ALTER TABLE public.business_settings 
ADD COLUMN IF NOT EXISTS profile_picture_url text DEFAULT '';

-- Create index for profile_picture_url
CREATE INDEX IF NOT EXISTS idx_business_settings_profile_picture_url ON public.business_settings (profile_picture_url);
