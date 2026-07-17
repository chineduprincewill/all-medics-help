/*
  # Create patient records tables

  1. New Tables
    - `medical_records`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, references profiles)
      - `provider_id` (uuid, references profiles)
      - `diagnosis` (text)
      - `treatment` (text)
      - `prescription` (text)
      - `notes` (text)
      - `date` (date)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

    - `medical_history`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, references profiles)
      - `condition` (text)
      - `diagnosed_date` (date)
      - `status` (text)
      - `notes` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for:
      - Patients can view their own records
      - Healthcare providers can manage records for their patients
      - Admins have full access
*/

-- Medical Records Table
CREATE TABLE IF NOT EXISTS medical_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES profiles(id) NOT NULL,
  provider_id uuid REFERENCES profiles(id) NOT NULL,
  diagnosis text NOT NULL,
  treatment text,
  prescription text,
  notes text,
  date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;

-- Medical History Table
CREATE TABLE IF NOT EXISTS medical_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES profiles(id) NOT NULL,
  condition text NOT NULL,
  diagnosed_date date NOT NULL,
  status text NOT NULL DEFAULT 'active',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT medical_history_status_check CHECK (status IN ('active', 'resolved', 'chronic'))
);

ALTER TABLE medical_history ENABLE ROW LEVEL SECURITY;

-- Policies for medical_records

-- Patients can view their own records
CREATE POLICY "Patients can view own medical records"
  ON medical_records
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = patient_id
  );

-- Healthcare providers can manage records for their patients
CREATE POLICY "Healthcare providers can manage medical records"
  ON medical_records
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

-- Admins have full access to medical records
CREATE POLICY "Admins have full access to medical records"
  ON medical_records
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

-- Policies for medical_history

-- Patients can view their own history
CREATE POLICY "Patients can view own medical history"
  ON medical_history
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = patient_id
  );

-- Healthcare providers can manage history for their patients
CREATE POLICY "Healthcare providers can manage medical history"
  ON medical_history
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
  );

-- Admins have full access to medical history
CREATE POLICY "Admins have full access to medical history"
  ON medical_history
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