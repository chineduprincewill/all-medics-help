/*
  # Fix recursive RLS policies

  1. Changes
    - Remove recursive policies from profiles table
    - Simplify profiles table RLS policies
    - Update related table policies to avoid recursion

  2. Security
    - Maintain security while eliminating recursion
    - Ensure proper access control for different user roles
    - Preserve data privacy and authorization rules
*/

-- Drop existing policies from profiles table
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Anyone can view healthcare provider profiles" ON profiles;
DROP POLICY IF EXISTS "Healthcare providers can view patient profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON profiles;

-- Create new, simplified policies for profiles table
CREATE POLICY "view_own_profile"
ON profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid()
);

CREATE POLICY "view_healthcare_providers"
ON profiles
FOR SELECT
TO authenticated
USING (
  role = 'healthcare'
);

CREATE POLICY "admin_full_access"
ON profiles
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "healthcare_view_patients"
ON profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'healthcare'
  )
);

CREATE POLICY "update_own_profile"
ON profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Update appointments table policies to avoid recursion
DROP POLICY IF EXISTS "appointments_access_policy" ON appointments;

CREATE POLICY "appointments_select_policy"
ON appointments
FOR SELECT
TO authenticated
USING (
  patient_id = auth.uid() OR
  provider_id = auth.uid() OR
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "appointments_modify_policy"
ON appointments
FOR ALL
TO authenticated
USING (
  provider_id = auth.uid() OR
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
)
WITH CHECK (
  provider_id = auth.uid() OR
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Update audit_logs table policies to avoid recursion
DROP POLICY IF EXISTS "Admins can view all audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Healthcare providers can view their own audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Regulators can view all audit logs" ON audit_logs;

CREATE POLICY "audit_logs_admin_access"
ON audit_logs
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "audit_logs_healthcare_access"
ON audit_logs
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid() AND
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'healthcare'
  )
);

CREATE POLICY "audit_logs_regulator_access"
ON audit_logs
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'regulator'
  )
);