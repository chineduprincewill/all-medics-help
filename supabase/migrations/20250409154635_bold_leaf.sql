/*
  # Fix profiles table RLS policy recursion

  1. Changes
    - Update the SELECT policy on profiles table to prevent infinite recursion
    - Split the policy into two separate policies for better clarity and performance
    - Remove the recursive appointment check from the main profile access policy

  2. Security
    - Maintains existing security rules while fixing the recursion issue
    - Users can still view their own profile
    - Healthcare providers can view profiles of their patients
    - Patients can view profiles of their healthcare providers
*/

-- Drop the existing problematic policy
DROP POLICY IF EXISTS "Enable select for users based on user_id" ON profiles;

-- Create new, separate policies that avoid recursion
CREATE POLICY "Users can view own profile"
ON profiles
FOR SELECT
TO authenticated
USING (
  auth.uid() = id
);

CREATE POLICY "Users can view related healthcare profiles"
ON profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM appointments
    WHERE 
      (appointments.provider_id = profiles.id AND appointments.patient_id = auth.uid())
      OR 
      (appointments.patient_id = profiles.id AND appointments.provider_id = auth.uid())
  )
);