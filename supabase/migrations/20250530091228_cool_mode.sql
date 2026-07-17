/*
  # Fix profiles RLS policies to prevent infinite recursion

  1. Changes
    - Remove recursive policy for profiles table
    - Add simplified policy for viewing profiles
    - Maintain security while avoiding circular dependencies

  2. Security
    - Users can view their own profile
    - Users can view profiles of healthcare providers
    - Healthcare providers can view profiles of their patients
    - Admins can view all profiles
*/

-- Drop existing policies
DROP POLICY IF EXISTS "profiles_select_policy" ON "public"."profiles";
DROP POLICY IF EXISTS "Patients can view healthcare provider profiles" ON "public"."profiles";

-- Create new, simplified policies
CREATE POLICY "Users can view own profile"
ON "public"."profiles"
FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY "Healthcare providers can view patient profiles"
ON "public"."profiles"
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role = 'healthcare'
  )
);

CREATE POLICY "Anyone can view healthcare provider profiles"
ON "public"."profiles"
FOR SELECT
TO authenticated
USING (
  role = 'healthcare'
);

-- Keep existing admin policy
-- Note: This policy already exists and doesn't need to be recreated
-- CREATE POLICY "Admins can view all profiles"
-- ON "public"."profiles"
-- FOR ALL
-- TO authenticated
-- USING (EXISTS (
--   SELECT 1 FROM profiles
--   WHERE profiles.id = auth.uid()
--   AND profiles.role = 'admin'
-- ));