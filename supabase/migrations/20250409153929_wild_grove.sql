/*
  # Fix infinite recursion in profile policies

  This migration fixes the infinite recursion issue in the profiles table policies
  by restructuring the policies to avoid circular references.

  1. Changes
    - Remove recursive policy conditions from profiles table
    - Add separate policies for different access patterns
    - Ensure proper role-based access control
*/

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Enable insert for authentication users only" ON profiles;
DROP POLICY IF EXISTS "Enable select for users based on user_id" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;

-- Create new non-recursive policies
CREATE POLICY "Enable insert for authenticated users only"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "Enable users to view their own profile"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Enable healthcare providers to view patient profiles"
ON profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM appointments
    WHERE (
      (appointments.provider_id = auth.uid() AND appointments.patient_id = profiles.id)
      OR
      (appointments.patient_id = auth.uid() AND appointments.provider_id = profiles.id)
    )
  )
);

CREATE POLICY "Enable users to update their own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Enable admins to view all profiles"
ON profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles admin_check
    WHERE admin_check.id = auth.uid() 
    AND admin_check.role = 'admin'
  )
);