/*
  # Add Verification Support to Licensing Authorities

  1. Changes
    - Add `regulator_profile_id` column to link licensing authorities to regulator profiles
    - Add `is_verified` column to track verification status
    - Update RLS policies to only show verified authorities to healthcare providers
    - Add policy for regulators to manage their own authorities

  2. Security
    - Only verified authorities are visible in healthcare provider dropdowns
    - Regulators can only manage their own authorities
    - Public can view verified authorities
*/

-- Add regulator_profile_id to link to regulator profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'licensing_authorities' AND column_name = 'regulator_profile_id'
  ) THEN
    ALTER TABLE licensing_authorities 
    ADD COLUMN regulator_profile_id uuid REFERENCES profiles(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Add is_verified column to track verification status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'licensing_authorities' AND column_name = 'is_verified'
  ) THEN
    ALTER TABLE licensing_authorities 
    ADD COLUMN is_verified boolean DEFAULT false NOT NULL;
  END IF;
END $$;

-- Add verified_at timestamp
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'licensing_authorities' AND column_name = 'verified_at'
  ) THEN
    ALTER TABLE licensing_authorities 
    ADD COLUMN verified_at timestamptz;
  END IF;
END $$;

-- Add verified_by to track which admin verified the authority
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'licensing_authorities' AND column_name = 'verified_by'
  ) THEN
    ALTER TABLE licensing_authorities 
    ADD COLUMN verified_by uuid REFERENCES admin_users(id);
  END IF;
END $$;

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_licensing_authorities_regulator_profile_id 
  ON licensing_authorities(regulator_profile_id);

CREATE INDEX IF NOT EXISTS idx_licensing_authorities_is_verified 
  ON licensing_authorities(is_verified);

-- Drop existing policies
DROP POLICY IF EXISTS "Anyone can view licensing authorities" ON licensing_authorities;
DROP POLICY IF EXISTS "Authenticated users can manage licensing authorities" ON licensing_authorities;

-- Policy: Only verified authorities are visible to healthcare providers
-- Regulators can always see their own authorities regardless of verification status
CREATE POLICY "View verified authorities or own authorities"
  ON licensing_authorities FOR SELECT
  TO authenticated
  USING (
    is_verified = true
    OR
    regulator_profile_id = auth.uid()
  );

-- Policy: Public (unauthenticated) can only view verified authorities
CREATE POLICY "Public can view verified authorities"
  ON licensing_authorities FOR SELECT
  TO anon
  USING (is_verified = true);

-- Policy: Regulators can create their own licensing authorities
CREATE POLICY "Regulators can create authorities"
  ON licensing_authorities FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'regulator'
      AND profiles.account_status = 'active'
    )
    AND regulator_profile_id = auth.uid()
  );

-- Policy: Regulators can update their own unverified authorities
CREATE POLICY "Regulators can update own unverified authorities"
  ON licensing_authorities FOR UPDATE
  TO authenticated
  USING (
    regulator_profile_id = auth.uid()
    AND is_verified = false
  )
  WITH CHECK (
    regulator_profile_id = auth.uid()
    AND is_verified = false
  );

-- Policy: Regulators can delete their own unverified authorities
CREATE POLICY "Regulators can delete own unverified authorities"
  ON licensing_authorities FOR DELETE
  TO authenticated
  USING (
    regulator_profile_id = auth.uid()
    AND is_verified = false
  );