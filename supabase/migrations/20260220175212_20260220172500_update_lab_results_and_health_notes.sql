/*
  # Update Lab Results and Health Notes Tables

  1. Changes to `lab_results`
    - Add `requested_by` field to track who ordered the test
    - Add `created_by_provider_id` to track which provider created the record
    - Update RLS policies to make lab results read-only for customers

  2. Changes to `health_notes`
    - Add `created_by_type` field ('customer' or 'provider')
    - Add `created_by_provider_id` for provider-created notes
    - Update RLS policies to allow both customers and providers to create notes

  3. Security
    - Maintain strict RLS policies
    - Users can view their own lab results but cannot create/edit them
    - Healthcare providers can create lab results for their patients
    - Both customers and providers can create health notes
*/

-- Add new columns to lab_results table
ALTER TABLE lab_results ADD COLUMN IF NOT EXISTS requested_by text;
ALTER TABLE lab_results ADD COLUMN IF NOT EXISTS created_by_provider_id uuid REFERENCES profiles(id);

-- Add new columns to health_notes table
ALTER TABLE health_notes ADD COLUMN IF NOT EXISTS created_by_type text DEFAULT 'customer';
ALTER TABLE health_notes ADD COLUMN IF NOT EXISTS created_by_provider_id uuid REFERENCES profiles(id);

-- Drop existing policies for lab_results to recreate them
DROP POLICY IF EXISTS "Users can insert own lab results" ON lab_results;
DROP POLICY IF EXISTS "Users can update own lab results" ON lab_results;
DROP POLICY IF EXISTS "Users can delete own lab results" ON lab_results;

-- Lab results can only be created by providers (not by customers directly)
CREATE POLICY "Healthcare providers can insert lab results"
  ON lab_results FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
  );

CREATE POLICY "Healthcare providers can update their created lab results"
  ON lab_results FOR UPDATE
  TO authenticated
  USING (created_by_provider_id = auth.uid())
  WITH CHECK (created_by_provider_id = auth.uid());

CREATE POLICY "Healthcare providers can delete their created lab results"
  ON lab_results FOR DELETE
  TO authenticated
  USING (created_by_provider_id = auth.uid());

-- Update health notes policies to allow provider creation
CREATE POLICY "Healthcare providers can insert health notes for patients"
  ON health_notes FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
  );

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_lab_results_requested_by ON lab_results(requested_by);
CREATE INDEX IF NOT EXISTS idx_lab_results_provider_id ON lab_results(created_by_provider_id);
CREATE INDEX IF NOT EXISTS idx_health_notes_created_by_type ON health_notes(created_by_type);
CREATE INDEX IF NOT EXISTS idx_health_notes_provider_id ON health_notes(created_by_provider_id);
