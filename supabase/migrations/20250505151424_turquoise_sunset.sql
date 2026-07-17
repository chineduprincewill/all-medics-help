/*
  # Fix Profiles Table RLS Policies

  This migration fixes the infinite recursion issue in the profiles table RLS policies
  by simplifying the policies and removing recursive checks.

  1. Changes
    - Drop existing problematic policies
    - Create new simplified policies for:
      - Basic profile access
      - Healthcare provider access
      - Admin access
    
  2. Security
    - Maintains proper access control
    - Prevents infinite recursion
    - Simplifies policy logic
*/

-- Drop all existing policies to start fresh
DROP POLICY IF EXISTS "Users can manage own profile" ON profiles;
DROP POLICY IF EXISTS "Healthcare providers can view patient profiles" ON profiles;
DROP POLICY IF EXISTS "Admins have full access" ON profiles;

-- Basic profile access - users can always access their own profile
CREATE POLICY "Enable basic profile access"
ON profiles
FOR ALL
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Healthcare-related access - for viewing profiles in appointments
CREATE POLICY "Enable healthcare-related access"
ON profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
    UNION
    SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
  )
);

-- Admin access - full access for admins
CREATE POLICY "Enable admin access"
ON profiles
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND (auth.users.raw_user_meta_data->>'role')::text = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND (auth.users.raw_user_meta_data->>'role')::text = 'admin'
  )
);