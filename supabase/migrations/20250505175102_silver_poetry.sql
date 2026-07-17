/*
  # Combine Previous Migrations

  This migration combines and deduplicates the changes from previous migrations:
  - 20250505150714_quiet_prism.sql
  - 20250505151424_turquoise_sunset.sql
  - 20250505171808_gentle_feather.sql

  1. Changes
    - Drop existing policies
    - Create new simplified policies
    - Add missing profile columns
    - Create necessary functions and triggers
    - Add appropriate indexes

  2. Security
    - Enable proper RLS policies
    - Ensure data integrity
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Enable basic profile access" ON profiles;
DROP POLICY IF EXISTS "Enable healthcare-related access" ON profiles;
DROP POLICY IF EXISTS "Enable admin access" ON profiles;
DROP POLICY IF EXISTS "Users can manage own profile" ON profiles;
DROP POLICY IF EXISTS "Healthcare providers can view patient profiles" ON profiles;
DROP POLICY IF EXISTS "Admins have full access" ON profiles;
DROP POLICY IF EXISTS "Users can view and edit own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view related profiles" ON profiles;

-- Add missing columns if they don't exist
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS email_verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS account_status text DEFAULT 'active'
  CHECK (account_status IN ('active', 'suspended', 'deactivated')),
ADD COLUMN IF NOT EXISTS last_login timestamptz,
ADD COLUMN IF NOT EXISTS login_count integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS terms_accepted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_email_verified ON profiles(email_verified);
CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_last_login ON profiles(last_login);
CREATE INDEX IF NOT EXISTS idx_profiles_terms_accepted ON profiles(terms_accepted);

-- Create new simplified policies
CREATE POLICY "Users can view and edit own profile"
ON profiles
FOR ALL
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view related profiles"
ON profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
    UNION
    SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
  )
);

-- Function to update login statistics
CREATE OR REPLACE FUNCTION update_login_stats()
RETURNS trigger AS $$
BEGIN
  UPDATE profiles
  SET 
    last_login = now(),
    login_count = COALESCE(login_count, 0) + 1
  WHERE id = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for login stats
DROP TRIGGER IF EXISTS on_auth_user_login ON auth.sessions;
CREATE TRIGGER on_auth_user_login
  AFTER INSERT ON auth.sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_login_stats();

-- Update existing profiles to have email_verified true if they exist
UPDATE profiles
SET email_verified = true
WHERE id IN (
  SELECT id FROM auth.users
  WHERE email_confirmed_at IS NOT NULL
);