/*
  # Add Prescription Management System

  1. New Tables
    - `prescriptions`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, references profiles)
      - `provider_id` (uuid, references profiles)
      - `medication_name` (text)
      - `dosage` (text)
      - `frequency` (text)
      - `duration` (text)
      - `instructions` (text)
      - `status` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `start_date` (date)
      - `end_date` (date)
      - `refills` (integer)
      - `refills_remaining` (integer)

  2. Security
    - Enable RLS on prescriptions table
    - Add policies for:
      - Patients can view their own prescriptions
      - Healthcare providers can manage prescriptions
      - Admins have full access
*/

CREATE TABLE prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES profiles(id) NOT NULL,
  provider_id uuid REFERENCES profiles(id) NOT NULL,
  medication_name text NOT NULL,
  dosage text NOT NULL,
  frequency text NOT NULL,
  duration text,
  instructions text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  refills integer DEFAULT 0,
  refills_remaining integer DEFAULT 0,
  CONSTRAINT prescriptions_status_check CHECK (status IN ('active', 'completed', 'cancelled')),
  CONSTRAINT prescriptions_refills_check CHECK (refills >= 0),
  CONSTRAINT prescriptions_refills_remaining_check CHECK (refills_remaining >= 0)
);

ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;

-- Patients can view their own prescriptions
CREATE POLICY "Patients can view own prescriptions"
  ON prescriptions
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = patient_id
  );

-- Healthcare providers can manage prescriptions
CREATE POLICY "Healthcare providers can manage prescriptions"
  ON prescriptions
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
    AND provider_id = auth.uid()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
    AND provider_id = auth.uid()
  );

-- Admins have full access
CREATE POLICY "Admins have full access to prescriptions"
  ON prescriptions
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );