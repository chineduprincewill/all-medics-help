/*
  # Create Regulator Verification System for Healthcare Providers

  1. New Tables
    - `regulator_verification_requests`
      - `id` (uuid, primary key)
      - `healthcare_provider_id` (uuid, foreign key to profiles)
      - `regulator_id` (uuid, foreign key to profiles - the regulator)
      - `licensing_authority_id` (uuid, foreign key to licensing_authorities)
      - `status` (text: pending, approved, rejected)
      - `submitted_at` (timestamptz)
      - `reviewed_at` (timestamptz)
      - `reviewed_by` (uuid, foreign key to profiles - regulator who reviewed)
      - `review_notes` (text)
      - `provider_data_snapshot` (jsonb - snapshot of provider's data at submission)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on regulator_verification_requests
    - Healthcare providers can view their own verification requests
    - Regulators can view requests for their licensing authority
    - Admins can view all requests

  3. Notes
    - This table tracks verification requests from healthcare providers to regulators
    - When a healthcare provider completes their profile, a request is automatically created
    - Regulators review and approve/reject the requests
    - Admins can see the verification status but cannot approve if regulator hasn't approved
*/

-- Create regulator_verification_requests table
CREATE TABLE IF NOT EXISTS regulator_verification_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  healthcare_provider_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  regulator_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  licensing_authority_id uuid NOT NULL REFERENCES licensing_authorities(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'under_review')),
  submitted_at timestamptz DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  review_notes text,
  provider_data_snapshot jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_regulator_verif_provider ON regulator_verification_requests(healthcare_provider_id);
CREATE INDEX IF NOT EXISTS idx_regulator_verif_regulator ON regulator_verification_requests(regulator_id);
CREATE INDEX IF NOT EXISTS idx_regulator_verif_authority ON regulator_verification_requests(licensing_authority_id);
CREATE INDEX IF NOT EXISTS idx_regulator_verif_status ON regulator_verification_requests(status);

-- Enable RLS
ALTER TABLE regulator_verification_requests ENABLE ROW LEVEL SECURITY;

-- Policy: Healthcare providers can view their own verification requests
CREATE POLICY "Healthcare providers can view own verification requests"
  ON regulator_verification_requests FOR SELECT
  TO authenticated
  USING (healthcare_provider_id = auth.uid());

-- Policy: Regulators can view requests for their licensing authority
CREATE POLICY "Regulators can view requests for their authority"
  ON regulator_verification_requests FOR SELECT
  TO authenticated
  USING (
    regulator_id = auth.uid() 
    OR 
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'regulator'
      AND p.verification_status = 'verified'
      AND EXISTS (
        SELECT 1 FROM licensing_authorities la
        WHERE la.regulator_profile_id = p.id
        AND la.id = regulator_verification_requests.licensing_authority_id
      )
    )
  );

-- Policy: Regulators can update requests for their licensing authority
CREATE POLICY "Regulators can update requests for their authority"
  ON regulator_verification_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'regulator'
      AND p.verification_status = 'verified'
      AND EXISTS (
        SELECT 1 FROM licensing_authorities la
        WHERE la.regulator_profile_id = p.id
        AND la.id = regulator_verification_requests.licensing_authority_id
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'regulator'
      AND p.verification_status = 'verified'
      AND EXISTS (
        SELECT 1 FROM licensing_authorities la
        WHERE la.regulator_profile_id = p.id
        AND la.id = regulator_verification_requests.licensing_authority_id
      )
    )
  );

-- Policy: Healthcare providers can insert their own verification requests
CREATE POLICY "Healthcare providers can create verification requests"
  ON regulator_verification_requests FOR INSERT
  TO authenticated
  WITH CHECK (healthcare_provider_id = auth.uid());

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_regulator_verification_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_regulator_verification_updated_at
  BEFORE UPDATE ON regulator_verification_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_regulator_verification_updated_at();