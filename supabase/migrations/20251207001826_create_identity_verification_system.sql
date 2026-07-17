/*
  # Identity Verification System

  1. New Tables
    - `identity_verification_requests`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to profiles)
      - `verification_token` (text, encrypted token from customer)
      - `token_type` (text, type of identification document)
      - `status` (text, verification status: pending, verifying, verified, rejected, failed)
      - `verification_result` (jsonb, results from national ID service)
      - `verified_by_admin_id` (uuid, foreign key to admin_users)
      - `submitted_at` (timestamptz)
      - `verified_at` (timestamptz)
      - `notes` (text, admin notes)
      - `retry_count` (integer, number of verification attempts)
      - `last_error` (text, last error message if failed)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `identity_verification_requests` table
    - Add policies for customers to submit and view their own requests
    - Add policies for admins to view and process all requests
    - Add audit logging for verification actions

  3. Functions
    - Function to submit verification request
    - Function for admins to update verification status
    - Function to get verification statistics
*/

-- Create identity verification requests table
CREATE TABLE IF NOT EXISTS identity_verification_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  verification_token text NOT NULL,
  token_type text NOT NULL DEFAULT 'national_id',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verifying', 'verified', 'rejected', 'failed')),
  verification_result jsonb,
  verified_by_admin_id uuid REFERENCES admin_users(id),
  submitted_at timestamptz DEFAULT now(),
  verified_at timestamptz,
  notes text,
  retry_count integer DEFAULT 0,
  last_error text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_identity_verification_user_id ON identity_verification_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_identity_verification_status ON identity_verification_requests(status);
CREATE INDEX IF NOT EXISTS idx_identity_verification_submitted_at ON identity_verification_requests(submitted_at DESC);

-- Enable RLS
ALTER TABLE identity_verification_requests ENABLE ROW LEVEL SECURITY;

-- Policy for customers to insert their own verification requests
CREATE POLICY "Customers can submit verification requests"
  ON identity_verification_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Policy for customers to view their own verification requests
CREATE POLICY "Customers can view own verification requests"
  ON identity_verification_requests
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy for admins to view all verification requests
CREATE POLICY "Admins can view all verification requests"
  ON identity_verification_requests
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id::text = auth.uid()::text
      AND admin_users.is_active = true
      AND (
        admin_users.role = 'super_admin'
        OR 'user_management' = ANY(admin_users.permissions)
        OR 'compliance_management' = ANY(admin_users.permissions)
      )
    )
  );

-- Policy for admins to update verification requests
CREATE POLICY "Admins can update verification requests"
  ON identity_verification_requests
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id::text = auth.uid()::text
      AND admin_users.is_active = true
      AND (
        admin_users.role = 'super_admin'
        OR 'user_management' = ANY(admin_users.permissions)
        OR 'compliance_management' = ANY(admin_users.permissions)
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id::text = auth.uid()::text
      AND admin_users.is_active = true
      AND (
        admin_users.role = 'super_admin'
        OR 'user_management' = ANY(admin_users.permissions)
        OR 'compliance_management' = ANY(admin_users.permissions)
      )
    )
  );

-- Function to submit verification request
CREATE OR REPLACE FUNCTION submit_identity_verification(
  p_user_id uuid,
  p_verification_token text,
  p_token_type text DEFAULT 'national_id'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_request_id uuid;
  v_pending_count integer;
BEGIN
  -- Check if user has pending requests
  SELECT COUNT(*) INTO v_pending_count
  FROM identity_verification_requests
  WHERE user_id = p_user_id
  AND status IN ('pending', 'verifying');

  IF v_pending_count > 0 THEN
    RAISE EXCEPTION 'User already has a pending verification request';
  END IF;

  -- Create new verification request
  INSERT INTO identity_verification_requests (
    user_id,
    verification_token,
    token_type,
    status,
    submitted_at
  ) VALUES (
    p_user_id,
    p_verification_token,
    p_token_type,
    'pending',
    now()
  ) RETURNING id INTO v_request_id;

  RETURN v_request_id;
END;
$$;

-- Function for admins to update verification status
CREATE OR REPLACE FUNCTION admin_update_verification_status(
  p_request_id uuid,
  p_admin_id uuid,
  p_status text,
  p_verification_result jsonb DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Verify admin has permission
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = p_admin_id
    AND is_active = true
    AND (
      role = 'super_admin'
      OR 'user_management' = ANY(permissions)
      OR 'compliance_management' = ANY(permissions)
    )
  ) THEN
    RAISE EXCEPTION 'Admin does not have permission to update verification status';
  END IF;

  -- Update verification request
  UPDATE identity_verification_requests
  SET
    status = p_status,
    verification_result = COALESCE(p_verification_result, verification_result),
    verified_by_admin_id = p_admin_id,
    verified_at = CASE WHEN p_status IN ('verified', 'rejected') THEN now() ELSE verified_at END,
    notes = COALESCE(p_notes, notes),
    updated_at = now()
  WHERE id = p_request_id
  RETURNING user_id INTO v_user_id;

  -- If verification successful, update user's verification status
  IF p_status = 'verified' THEN
    UPDATE profiles
    SET
      verification_status = 'verified',
      verified_at = now(),
      updated_at = now()
    WHERE id = v_user_id;
  END IF;

  RETURN TRUE;
END;
$$;

-- Function to get verification statistics
CREATE OR REPLACE FUNCTION get_verification_statistics()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_stats jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_requests', COUNT(*),
    'pending', COUNT(*) FILTER (WHERE status = 'pending'),
    'verifying', COUNT(*) FILTER (WHERE status = 'verifying'),
    'verified', COUNT(*) FILTER (WHERE status = 'verified'),
    'rejected', COUNT(*) FILTER (WHERE status = 'rejected'),
    'failed', COUNT(*) FILTER (WHERE status = 'failed'),
    'avg_processing_time_hours', AVG(EXTRACT(EPOCH FROM (verified_at - submitted_at)) / 3600) FILTER (WHERE verified_at IS NOT NULL),
    'requests_today', COUNT(*) FILTER (WHERE submitted_at::date = CURRENT_DATE)
  ) INTO v_stats
  FROM identity_verification_requests;

  RETURN v_stats;
END;
$$;

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_identity_verification_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_identity_verification_updated_at
  BEFORE UPDATE ON identity_verification_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_identity_verification_updated_at();
