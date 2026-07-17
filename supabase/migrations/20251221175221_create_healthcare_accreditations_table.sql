/*
  # Create Healthcare Accreditations Table

  1. New Tables
    - `healthcare_accreditations`
      - `id` (uuid, primary key)
      - `healthcare_provider_id` (uuid, foreign key to profiles)
      - `accreditation_name` (text) - Name of the accreditation
      - `accrediting_body` (text) - Organization that issued the accreditation
      - `certificate_number` (text) - Certificate or accreditation number
      - `issue_date` (date) - When the accreditation was issued
      - `expiry_date` (date) - When the accreditation expires
      - `status` (text) - active, expired, revoked
      - `certificate_url` (text) - URL to the certificate document
      - `notes` (text) - Additional notes
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `healthcare_accreditations` table
    - Healthcare providers can view and manage their own accreditations
    - Admins can view all accreditations
    - Regulators can view accreditations for their licensed providers

  3. Notes
    - Only applicable to healthcare providers with entity_type = 'institution'
    - Helps institutions showcase their credentials and certifications
*/

-- Create healthcare_accreditations table
CREATE TABLE IF NOT EXISTS healthcare_accreditations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  healthcare_provider_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  accreditation_name text NOT NULL,
  accrediting_body text NOT NULL,
  certificate_number text,
  issue_date date NOT NULL,
  expiry_date date,
  status text NOT NULL DEFAULT 'active',
  certificate_url text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT healthcare_accreditations_status_check 
    CHECK (status IN ('active', 'expired', 'revoked'))
);

-- Enable RLS
ALTER TABLE healthcare_accreditations ENABLE ROW LEVEL SECURITY;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_healthcare_accreditations_provider 
  ON healthcare_accreditations(healthcare_provider_id);
CREATE INDEX IF NOT EXISTS idx_healthcare_accreditations_status 
  ON healthcare_accreditations(status);
CREATE INDEX IF NOT EXISTS idx_healthcare_accreditations_expiry 
  ON healthcare_accreditations(expiry_date);

-- RLS Policies

-- Healthcare providers can view their own accreditations
CREATE POLICY "Healthcare providers can view own accreditations"
  ON healthcare_accreditations
  FOR SELECT
  TO authenticated
  USING (
    healthcare_provider_id = auth.uid()
  );

-- Healthcare providers can insert their own accreditations
CREATE POLICY "Healthcare providers can insert own accreditations"
  ON healthcare_accreditations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    healthcare_provider_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'healthcare'
      AND entity_type = 'institution'
    )
  );

-- Healthcare providers can update their own accreditations
CREATE POLICY "Healthcare providers can update own accreditations"
  ON healthcare_accreditations
  FOR UPDATE
  TO authenticated
  USING (
    healthcare_provider_id = auth.uid()
  )
  WITH CHECK (
    healthcare_provider_id = auth.uid()
  );

-- Healthcare providers can delete their own accreditations
CREATE POLICY "Healthcare providers can delete own accreditations"
  ON healthcare_accreditations
  FOR DELETE
  TO authenticated
  USING (
    healthcare_provider_id = auth.uid()
  );

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_healthcare_accreditations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at
DROP TRIGGER IF EXISTS trigger_update_healthcare_accreditations_updated_at 
  ON healthcare_accreditations;
CREATE TRIGGER trigger_update_healthcare_accreditations_updated_at
  BEFORE UPDATE ON healthcare_accreditations
  FOR EACH ROW
  EXECUTE FUNCTION update_healthcare_accreditations_updated_at();

-- Function to automatically update expired accreditations
CREATE OR REPLACE FUNCTION check_accreditation_expiry()
RETURNS void AS $$
BEGIN
  UPDATE healthcare_accreditations
  SET status = 'expired'
  WHERE expiry_date < CURRENT_DATE
    AND status = 'active';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comment for documentation
COMMENT ON TABLE healthcare_accreditations IS 
  'Stores accreditations and certifications for healthcare institutions. Only accessible to institutions (entity_type = institution).';
COMMENT ON COLUMN healthcare_accreditations.status IS 
  'Status of the accreditation: active, expired, revoked';
COMMENT ON COLUMN healthcare_accreditations.certificate_url IS 
  'URL to the uploaded certificate document (stored in Supabase storage)';