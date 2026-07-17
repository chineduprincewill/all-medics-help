/*
  # Fix RLS Policies for Appointments Table

  1. Changes
    - Drop existing RLS policies for appointments table
    - Create new RLS policies with proper access control
    - Add policies for admins, healthcare providers, and patients

  2. Security
    - Update RLS policies to properly handle appointment access
    - Ensure healthcare providers can access their appointments
    - Allow patients to view their own appointments
    - Grant admins full access
*/

-- Drop existing RLS policies for appointments table
DROP POLICY IF EXISTS "Admins have full access to appointments" ON appointments;
DROP POLICY IF EXISTS "Healthcare providers can view and manage appointments" ON appointments;
DROP POLICY IF EXISTS "Patients can view own appointments" ON appointments;

-- Create new RLS policies for appointments table
CREATE POLICY "Admins have full access to appointments"
ON appointments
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

CREATE POLICY "Healthcare providers can manage their appointments"
ON appointments
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'healthcare'
    AND appointments.provider_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'healthcare'
    AND appointments.provider_id = auth.uid()
  )
);

CREATE POLICY "Patients can view and manage their appointments"
ON appointments
FOR ALL
TO authenticated
USING (
  appointments.patient_id = auth.uid()
)
WITH CHECK (
  appointments.patient_id = auth.uid()
);