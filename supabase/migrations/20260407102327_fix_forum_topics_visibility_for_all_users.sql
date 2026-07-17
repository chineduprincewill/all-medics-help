/*
  # Fix Forum Topics Visibility

  1. Issue
    - Current policy only allows forum members to view approved topics
    - Non-members (browsing users) cannot see approved topics even though they should be public

  2. Changes
    - Add policy for all authenticated users to view approved topics
    - This allows users to browse forum content before joining

  3. Security
    - Only approved topics are visible to non-members
    - Users can still see their own pending topics if they're members
*/

-- Drop existing policy and recreate with better logic
DROP POLICY IF EXISTS "Forum members can view approved topics" ON forum_topics;

-- Policy for authenticated users to view approved topics (public content)
CREATE POLICY "Authenticated users can view approved topics"
  ON forum_topics
  FOR SELECT
  TO authenticated
  USING (status = 'approved');

-- Policy for forum members to view their own topics (regardless of status)
CREATE POLICY "Members can view own topics"
  ON forum_topics
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id = forum_topics.membership_id
      AND forum_memberships.user_id = auth.uid()
    )
  );

-- Admins policy already exists for managing all topics
