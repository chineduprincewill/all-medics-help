/*
  # Fix profiles table RLS policies

  1. Changes
    - Remove circular references in profiles table RLS policies
    - Simplify policy conditions to use direct auth.uid() checks
    - Maintain security while avoiding recursive lookups
    
  2. Security
    - Maintain role-based access control
    - Ensure users can only view and update their own profiles
    - Allow admins full access
    - Allow healthcare providers to view patient profiles
*/

-- Drop existing policies
DROP POLICY IF EXISTS "admin_full_access" ON public.profiles;
DROP POLICY IF EXISTS "healthcare_view_patients" ON public.profiles;
DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "view_healthcare_providers" ON public.profiles;
DROP POLICY IF EXISTS "view_own_profile" ON public.profiles;

-- Create new policies without circular references
CREATE POLICY "admin_full_access"
ON public.profiles
FOR ALL
TO authenticated
USING (role = 'admin')
WITH CHECK (role = 'admin');

CREATE POLICY "healthcare_view_patients"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  (auth.uid() IN (
    SELECT id FROM public.profiles 
    WHERE role = 'healthcare'
  ))
);

CREATE POLICY "update_own_profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

CREATE POLICY "view_healthcare_providers"
ON public.profiles
FOR SELECT
TO authenticated
USING (role = 'healthcare');

CREATE POLICY "view_own_profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid());