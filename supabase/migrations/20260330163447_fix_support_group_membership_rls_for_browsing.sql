/*
  # Fix Support Group Membership RLS for Browsing

  1. Changes
    - Add policy to allow forum members to view membership status of groups in their forum
    - This allows users to see if they're members when browsing support groups

  2. Security
    - Users can only view memberships for support groups in forums they're members of
    - Users can always see their own membership status
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Group members can view memberships" ON support_group_memberships;

-- Create comprehensive policy for viewing memberships
CREATE POLICY "Forum members can view support group memberships"
  ON support_group_memberships FOR SELECT
  TO authenticated
  USING (
    -- Users can always view their own memberships
    auth.uid() = user_id
    OR
    -- Forum members can view memberships of groups in their forums
    EXISTS (
      SELECT 1 
      FROM support_groups sg
      JOIN forum_memberships fm ON fm.forum_id = sg.forum_id
      WHERE sg.id = support_group_memberships.support_group_id
      AND fm.user_id = auth.uid()
      AND fm.is_active = true
    )
  );
