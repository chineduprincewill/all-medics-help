/*
  # Remove recursive admin policy from profiles

  1. Changes
    - Drop the problematic "Admins can view all profiles" policy
    - Keep only non-recursive policies
    - Admin access will be handled at application level or through separate admin functions
  
  2. Security
    - Users can still view and update their own profiles
    - Users can view profiles related through appointments
    - Admins will use service role or admin-specific functions for full access
*/

-- Drop the problematic admin policy that causes recursion
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

-- Verify remaining policies are safe
-- Users can view own profile: auth.uid() = id (no recursion)
-- Users can update own profile: auth.uid() = id (no recursion)
-- Users can insert own profile: auth.uid() = id (no recursion)
-- Users can view appointment-related profiles: queries appointments table only (no recursion)
