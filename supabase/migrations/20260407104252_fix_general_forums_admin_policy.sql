/*
  # Fix general_forums Admin Policy

  1. Issue
    - general_forums admin policy checks profiles.role = 'admin'
    - Should check admin_users table instead

  2. Changes
    - Update admin policy to use admin_users table
*/

DROP POLICY IF EXISTS "Admins can manage forums" ON general_forums;

CREATE POLICY "Admins can manage forums"
  ON general_forums
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.is_active = true
    )
  );
