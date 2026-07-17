/*
  # Fix Profiles Table Schema

  This migration consolidates all profile-related changes and ensures they are properly applied.

  1. Changes
    - Add all missing columns to profiles table
    - Add proper constraints and checks
    - Create necessary indexes
    - Update RLS policies
    - Add triggers for stats and validation

  2. Security
    - Maintain existing RLS policies
    - Add validation for sensitive fields
    - Ensure proper access control
*/

-- Add all missing columns
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS email_verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS account_status text DEFAULT 'active',
ADD COLUMN IF NOT EXISTS last_login timestamptz,
ADD COLUMN IF NOT EXISTS login_count integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS terms_accepted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz,
ADD COLUMN IF NOT EXISTS first_name text,
ADD COLUMN IF NOT EXISTS last_name text,
ADD COLUMN IF NOT EXISTS phone_number text,
ADD COLUMN IF NOT EXISTS date_of_birth date,
ADD COLUMN IF NOT EXISTS gender text,
ADD COLUMN IF NOT EXISTS address text,
ADD COLUMN IF NOT EXISTS emergency_contact jsonb DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS specialization text,
ADD COLUMN IF NOT EXISTS license_number text,
ADD COLUMN IF NOT EXISTS verified_at timestamptz,
ADD COLUMN IF NOT EXISTS verification_status text DEFAULT 'pending';

-- Add or update constraints
DO $$ BEGIN
  -- Drop existing constraints if they exist
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS account_status_check;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS gender_check;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS verification_status_check;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS healthcare_provider_requirements;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS first_name_check;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS last_name_check;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS first_name_length;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS last_name_length;

  -- Create new constraints
  ALTER TABLE profiles
  ADD CONSTRAINT account_status_check 
    CHECK (account_status IN ('active', 'suspended', 'deactivated'));

  ALTER TABLE profiles
  ADD CONSTRAINT gender_check 
    CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say'));

  ALTER TABLE profiles
  ADD CONSTRAINT verification_status_check 
    CHECK (verification_status IN ('pending', 'verified', 'rejected'));

  ALTER TABLE profiles
  ADD CONSTRAINT healthcare_provider_requirements
  CHECK (
    (role != 'healthcare') OR
    (
      role = 'healthcare' AND
      specialization IS NOT NULL AND
      license_number IS NOT NULL
    )
  );

  ALTER TABLE profiles
  ADD CONSTRAINT first_name_check CHECK (first_name ~ '^[A-Za-z\-]+$'),
  ADD CONSTRAINT last_name_check CHECK (last_name ~ '^[A-Za-z\-]+$'),
  ADD CONSTRAINT first_name_length CHECK (length(first_name) <= 50),
  ADD CONSTRAINT last_name_length CHECK (length(last_name) <= 50);
END $$;

-- Create or replace indexes
DROP INDEX IF EXISTS idx_profiles_email_verified;
DROP INDEX IF EXISTS idx_profiles_account_status;
DROP INDEX IF EXISTS idx_profiles_last_login;
DROP INDEX IF EXISTS idx_profiles_terms_accepted;
DROP INDEX IF EXISTS idx_profiles_verification_status;
DROP INDEX IF EXISTS idx_profiles_specialization;
DROP INDEX IF EXISTS idx_profiles_license_number;
DROP INDEX IF EXISTS profiles_first_name_idx;
DROP INDEX IF EXISTS profiles_last_name_idx;

CREATE INDEX idx_profiles_email_verified ON profiles(email_verified);
CREATE INDEX idx_profiles_account_status ON profiles(account_status);
CREATE INDEX idx_profiles_last_login ON profiles(last_login);
CREATE INDEX idx_profiles_terms_accepted ON profiles(terms_accepted);
CREATE INDEX idx_profiles_verification_status ON profiles(verification_status);
CREATE INDEX idx_profiles_specialization ON profiles(specialization);
CREATE INDEX idx_profiles_license_number ON profiles(license_number);
CREATE INDEX profiles_first_name_idx ON profiles(first_name);
CREATE INDEX profiles_last_name_idx ON profiles(last_name);

-- Update RLS policies
DROP POLICY IF EXISTS "Users can view and edit own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view related profiles" ON profiles;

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

-- Function to validate emergency contact
CREATE OR REPLACE FUNCTION validate_emergency_contact()
RETURNS trigger AS $$
BEGIN
  IF NEW.emergency_contact IS NOT NULL AND NEW.emergency_contact != '{}'::jsonb THEN
    IF NOT (
      NEW.emergency_contact ? 'name' AND
      NEW.emergency_contact ? 'relationship' AND
      NEW.emergency_contact ? 'phone'
    ) THEN
      RAISE EXCEPTION 'Emergency contact must include name, relationship, and phone number';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for emergency contact validation
DROP TRIGGER IF EXISTS validate_emergency_contact_trigger ON profiles;
CREATE TRIGGER validate_emergency_contact_trigger
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION validate_emergency_contact();

-- Update existing profiles to have email_verified true if they exist
UPDATE profiles
SET email_verified = true
WHERE id IN (
  SELECT id FROM auth.users
  WHERE email_confirmed_at IS NOT NULL
);