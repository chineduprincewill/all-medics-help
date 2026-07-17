/*
  # Add Missing Profile Columns

  1. Changes
    - Add email_verified column
    - Add account_status column
    - Add last_login column
    - Add login_count column
    - Add terms_accepted and terms_accepted_at columns
    - Add function to track login statistics

  2. Security
    - Add appropriate constraints and defaults
    - Create indexes for performance
*/

-- Add missing columns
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