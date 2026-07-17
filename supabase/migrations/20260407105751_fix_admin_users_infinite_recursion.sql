/*
  # Fix Admin Users Infinite Recursion

  1. Problem
    - The admin_users RLS policies check the admin_users table itself
    - This creates infinite recursion: "to read admin_users, you must be in admin_users, but to check if you're in admin_users, we need to read admin_users..."
    - Error: "infinite recursion detected in policy for relation admin_users"

  2. Solution
    - Admin users are already authenticated via auth.users
    - Instead of checking the admin_users table in the policy, we use a different approach:
      - Allow authenticated users to read their own admin record (auth.uid() = id)
      - This breaks the recursion since we're only checking the current row, not querying the whole table
    - For super admin operations, we need a function with SECURITY DEFINER to bypass RLS

  3. Security
    - Users can only see their own admin record
    - Super admins can manage all admin users through a dedicated function
*/

-- Drop existing recursive policies
DROP POLICY IF EXISTS "Admins can view all admin users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can manage admin users" ON admin_users;

-- Allow users to view their own admin record (no recursion)
CREATE POLICY "Users can view own admin record"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Create a security definer function to check if current user is super admin
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM admin_users
    WHERE id = auth.uid()
    AND role = 'super_admin'
    AND is_active = true
  );
END;
$$;

-- Super admins can manage all admin users (using the function)
CREATE POLICY "Super admins can manage admin users"
  ON admin_users
  FOR ALL
  TO authenticated
  USING (is_super_admin())
  WITH CHECK (is_super_admin());
