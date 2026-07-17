/*
  # Fix general_forums Admin Policy to See All Forums

  1. Issue
    - The current admin policy uses "FOR ALL" which doesn't include a USING clause for SELECT
    - Admins need explicit SELECT access to view all forums (active and inactive)
    - The "Anyone can view active forums" policy only allows active forums

  2. Changes
    - Drop the generic "FOR ALL" admin policy
    - Create separate policies for admin SELECT, INSERT, UPDATE, DELETE
    - This ensures admins can see and manage all forums regardless of is_active status

  3. Security
    - Only active admin users can manage forums
    - Regular users can only view active forums
*/

-- Drop existing admin policy
DROP POLICY IF EXISTS "Admins can manage forums" ON general_forums;

-- Admin can SELECT all forums (active and inactive)
CREATE POLICY "Admins can view all forums"
  ON general_forums
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.is_active = true
    )
  );

-- Admin can INSERT forums
CREATE POLICY "Admins can create forums"
  ON general_forums
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.is_active = true
    )
  );

-- Admin can UPDATE forums
CREATE POLICY "Admins can update forums"
  ON general_forums
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.is_active = true
    )
  );

-- Admin can DELETE forums
CREATE POLICY "Admins can delete forums"
  ON general_forums
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.is_active = true
    )
  );
