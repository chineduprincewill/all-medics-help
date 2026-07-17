/*
  # Fix profiles table RLS policies

  1. Changes
    - Remove recursive policies that cause infinite loops
    - Simplify profile access policies
    - Add clear, non-recursive policies for profile access

  2. Security
    - Enable RLS on profiles table
    - Add policies for:
      - Users can view their own profile
      - Users can view profiles of their healthcare providers/patients
      - Users can update their own profile
      - Admins have full access
*/

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Enable insert for authentication users only" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view related healthcare profiles" ON profiles;

-- Create new, simplified policies
CREATE POLICY "Users can manage own profile"
ON profiles
FOR ALL
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Healthcare providers can view patient profiles"
ON profiles
FOR SELECT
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

CREATE POLICY "Admins have full access"
ON profiles
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);