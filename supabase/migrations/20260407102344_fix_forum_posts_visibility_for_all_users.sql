/*
  # Fix Forum Posts Visibility

  1. Issue
    - Current policy is complex and may not allow all authenticated users to view approved posts
    - Non-members cannot browse public approved forum content

  2. Changes
    - Simplify policies for better clarity
    - Ensure approved, non-private posts are visible to all authenticated users
    - Members can see their own posts regardless of status
    - Private posts only visible to sender and recipient

  3. Security
    - Public approved posts visible to all authenticated users
    - Private posts restricted to participants
    - Users can see their own posts
*/

-- Drop existing complex policy
DROP POLICY IF EXISTS "Forum members can view approved posts" ON forum_posts;

-- Policy for authenticated users to view approved public posts
CREATE POLICY "Authenticated users can view approved public posts"
  ON forum_posts
  FOR SELECT
  TO authenticated
  USING (
    status = 'approved' 
    AND is_private = false
  );

-- Policy for members to view their own posts (any status)
CREATE POLICY "Members can view own posts"
  ON forum_posts
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id = forum_posts.membership_id
      AND forum_memberships.user_id = auth.uid()
    )
  );

-- Policy for private messages (sender and recipient can view)
CREATE POLICY "Members can view private messages"
  ON forum_posts
  FOR SELECT
  TO authenticated
  USING (
    is_private = true
    AND EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id IN (forum_posts.membership_id, forum_posts.recipient_membership_id)
      AND forum_memberships.user_id = auth.uid()
    )
  );

-- Admin and update policies already exist
