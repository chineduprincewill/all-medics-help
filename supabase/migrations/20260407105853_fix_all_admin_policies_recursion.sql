/*
  # Fix All Admin Policy Infinite Recursion Issues

  1. Problem
    - Multiple tables have RLS policies that check admin_users table
    - This causes infinite recursion when querying those tables
    - Affected tables: general_forums, forum_topics, forum_posts, forum_requests, etc.

  2. Solution
    - Create SECURITY DEFINER helper functions to check admin status
    - These functions bypass RLS when checking admin_users
    - Update all policies to use these functions instead of direct admin_users queries

  3. Functions Created
    - is_active_admin(): Check if user is any active admin
    - is_admin_with_permission(permission): Check if admin has specific permission
    
  4. Security
    - Functions use SECURITY DEFINER to bypass RLS safely
    - All admin checks are centralized and consistent
*/

-- Helper function to check if current user is an active admin
CREATE OR REPLACE FUNCTION is_active_admin()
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
    AND is_active = true
  );
END;
$$;

-- Helper function to check if admin has specific permission
CREATE OR REPLACE FUNCTION is_admin_with_permission(required_permission text)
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
    AND is_active = true
    AND (
      role = 'super_admin'
      OR required_permission = ANY(permissions)
    )
  );
END;
$$;

-- ============================================
-- Fix general_forums policies
-- ============================================

DROP POLICY IF EXISTS "Admins can view all forums" ON general_forums;
DROP POLICY IF EXISTS "Admins can create forums" ON general_forums;
DROP POLICY IF EXISTS "Admins can update forums" ON general_forums;
DROP POLICY IF EXISTS "Admins can delete forums" ON general_forums;

CREATE POLICY "Admins can view all forums"
  ON general_forums FOR SELECT
  TO authenticated
  USING (is_active_admin());

CREATE POLICY "Admins can create forums"
  ON general_forums FOR INSERT
  TO authenticated
  WITH CHECK (is_active_admin());

CREATE POLICY "Admins can update forums"
  ON general_forums FOR UPDATE
  TO authenticated
  USING (is_active_admin())
  WITH CHECK (is_active_admin());

CREATE POLICY "Admins can delete forums"
  ON general_forums FOR DELETE
  TO authenticated
  USING (is_active_admin());

-- ============================================
-- Fix forum_topics policies
-- ============================================

DROP POLICY IF EXISTS "Admins can manage all topics" ON forum_topics;

CREATE POLICY "Admins can manage all topics"
  ON forum_topics FOR ALL
  TO authenticated
  USING (is_active_admin())
  WITH CHECK (is_active_admin());

-- ============================================
-- Fix forum_posts policies
-- ============================================

DROP POLICY IF EXISTS "Admins can manage all posts" ON forum_posts;

CREATE POLICY "Admins can manage all posts"
  ON forum_posts FOR ALL
  TO authenticated
  USING (is_active_admin())
  WITH CHECK (is_active_admin());

-- ============================================
-- Fix forum_requests policies
-- ============================================

DROP POLICY IF EXISTS "Admins can view all requests" ON forum_requests;
DROP POLICY IF EXISTS "Admins can update requests" ON forum_requests;

CREATE POLICY "Admins can view all requests"
  ON forum_requests FOR SELECT
  TO authenticated
  USING (is_active_admin());

CREATE POLICY "Admins can update requests"
  ON forum_requests FOR UPDATE
  TO authenticated
  USING (is_active_admin())
  WITH CHECK (is_active_admin());

-- ============================================
-- Fix identity_verification_requests policies
-- ============================================

DROP POLICY IF EXISTS "Admins can view all verification requests" ON identity_verification_requests;
DROP POLICY IF EXISTS "Admins can update verification requests" ON identity_verification_requests;

CREATE POLICY "Admins can view all verification requests"
  ON identity_verification_requests FOR SELECT
  TO authenticated
  USING (
    is_admin_with_permission('user_management') 
    OR is_admin_with_permission('compliance_management')
  );

CREATE POLICY "Admins can update verification requests"
  ON identity_verification_requests FOR UPDATE
  TO authenticated
  USING (
    is_admin_with_permission('user_management') 
    OR is_admin_with_permission('compliance_management')
  )
  WITH CHECK (
    is_admin_with_permission('user_management') 
    OR is_admin_with_permission('compliance_management')
  );

-- ============================================
-- Fix regulatory_complaints policies
-- ============================================

DROP POLICY IF EXISTS "Admins can view all complaints" ON regulatory_complaints;
DROP POLICY IF EXISTS "Admins can update all complaints" ON regulatory_complaints;

CREATE POLICY "Admins can view all complaints"
  ON regulatory_complaints FOR SELECT
  TO authenticated
  USING (is_active_admin());

CREATE POLICY "Admins can update all complaints"
  ON regulatory_complaints FOR UPDATE
  TO authenticated
  USING (is_active_admin())
  WITH CHECK (is_active_admin());
