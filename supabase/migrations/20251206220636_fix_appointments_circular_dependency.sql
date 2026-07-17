/*
  # Fix circular dependency in RLS policies

  1. Problem
    - Appointments policies query profiles table to check roles
    - Profiles policies query appointments table
    - This creates infinite recursion
  
  2. Solution
    - Remove role-checking policies from appointments that query profiles
    - Use simpler direct policies instead
    - Keep the profiles policy that checks appointments (it's useful)
  
  3. Changes
    - Drop problematic admin and healthcare policies on appointments
    - Create simpler policies that don't cause recursion
*/

-- Drop the policies that cause circular dependency
DROP POLICY IF EXISTS "Admins have full access to appointments" ON public.appointments;
DROP POLICY IF EXISTS "Healthcare providers can manage their appointments" ON public.appointments;

-- Create simpler policies that don't query profiles
CREATE POLICY "Healthcare providers can manage their appointments"
  ON appointments
  FOR ALL
  TO authenticated
  USING (provider_id = auth.uid());

-- Note: Admin access will be handled via service role or admin-specific functions
-- This prevents the circular dependency with profiles table
