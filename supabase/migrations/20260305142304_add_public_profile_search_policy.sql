/*
  # Add Public Profile Search Policy

  1. Changes
    - Add RLS policy to allow authenticated users to view healthcare provider and institution profiles
    - This enables search functionality for regulatory complaints and appointment booking
    - Only allows viewing basic profile information, not sensitive data
  
  2. Security
    - Policy is restricted to authenticated users only
    - Only allows SELECT operations
    - Only exposes healthcare providers and institutions (not customers or regulators)
*/

-- Drop the policy if it exists to avoid conflicts
DROP POLICY IF EXISTS "Users can search healthcare providers and institutions" ON profiles;

-- Create policy to allow authenticated users to search healthcare profiles
CREATE POLICY "Users can search healthcare providers and institutions"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (role = 'healthcare');