/*
  # Fix Forum RLS Policies to Use admin_users Table

  1. Issue
    - RLS policies for forum_requests, forum_topics, and forum_posts check profiles.role = 'admin'
    - Admin users are stored in admin_users table, not in profiles with role field
    - This causes all admin operations to fail

  2. Changes
    - Update all admin RLS policies to check admin_users table instead of profiles
    - Check for is_active = true in admin_users

  3. Security
    - Only active admin users can manage forum content
    - Regular users cannot bypass admin checks
*/

-- Fix forum_requests policies
DROP POLICY IF EXISTS "Admins can view all requests" ON forum_requests;
DROP POLICY IF EXISTS "Admins can update requests" ON forum_requests;

CREATE POLICY "Admins can view all requests"
  ON forum_requests
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.is_active = true
    )
  );

CREATE POLICY "Admins can update requests"
  ON forum_requests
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

-- Fix forum_topics policies
DROP POLICY IF EXISTS "Admins can manage all topics" ON forum_topics;

CREATE POLICY "Admins can manage all topics"
  ON forum_topics
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.is_active = true
    )
  );

-- Fix forum_posts policies
DROP POLICY IF EXISTS "Admins can manage all posts" ON forum_posts;

CREATE POLICY "Admins can manage all posts"
  ON forum_posts
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.is_active = true
    )
  );
