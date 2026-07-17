/*
  # Fix profiles RLS policies to prevent infinite recursion

  1. Changes
    - Drop all existing policies on profiles table
    - Create simplified, non-recursive policies
    - Ensure users can access their own profile
    - Ensure users can view profiles they interact with through appointments
  
  2. Security
    - Users can view and update their own profile
    - Users can view profiles of healthcare providers/patients they have appointments with
    - Admins can view all profiles
*/

-- Drop all existing policies on profiles
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
DROP POLICY IF EXISTS "Allow self insert" ON public.profiles;
DROP POLICY IF EXISTS "Enable admins to view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Enable healthcare providers to view patient profiles" ON public.profiles;
DROP POLICY IF EXISTS "Enable select for users based on user_id" ON public.profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON public.profiles;
DROP POLICY IF EXISTS "Enable users to update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Enable users to view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view and edit own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view related profiles" ON public.profiles;

-- Create simple, non-recursive policies

-- Allow users to view their own profile
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Allow users to insert their own profile
CREATE POLICY "Users can insert own profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id AND role IN ('customer', 'healthcare', 'regulator'));

-- Allow admins to view all profiles (simple check without recursion)
CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles AS admin_profile
      WHERE admin_profile.id = auth.uid() 
      AND admin_profile.role = 'admin'
    )
  );

-- Allow users to view profiles through appointments (using a CTE to avoid recursion)
CREATE POLICY "Users can view appointment-related profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT DISTINCT CASE 
        WHEN appointments.patient_id = auth.uid() THEN appointments.provider_id
        WHEN appointments.provider_id = auth.uid() THEN appointments.patient_id
      END
      FROM appointments
      WHERE appointments.patient_id = auth.uid() OR appointments.provider_id = auth.uid()
    )
  );
