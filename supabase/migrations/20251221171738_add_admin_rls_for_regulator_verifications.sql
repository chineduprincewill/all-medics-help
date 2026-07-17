/*
  # Add Admin RLS Policies for Regulator Verification Requests

  1. Changes
    - Add RLS policy for admins to view all regulator_verification_requests
    - Admins need full visibility for oversight and compliance

  2. Security
    - Only users with admin role can access all verification requests
*/

-- Policy: Admins can view all regulator verification requests
CREATE POLICY "Admins can view all regulator verification requests"
  ON regulator_verification_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );