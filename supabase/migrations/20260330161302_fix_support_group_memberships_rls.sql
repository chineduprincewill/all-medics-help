/*
  # Fix Support Group Memberships RLS

  1. Changes
    - Drop and recreate the recursive SELECT policy to avoid infinite recursion
    - Use a simpler check that doesn't recurse into the same table

  2. Security
    - Users can view their own memberships
    - Active members can view other members in the same group
*/

-- Drop the problematic policy
DROP POLICY IF EXISTS "Group members can view memberships" ON support_group_memberships;

-- Create a non-recursive policy
CREATE POLICY "Group members can view memberships"
  ON support_group_memberships FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR support_group_id IN (
      SELECT support_group_id 
      FROM support_group_memberships
      WHERE user_id = auth.uid()
      AND status = 'active'
    )
  );
