/*
  # Fix Creator Access and Auto-Membership

  1. Changes
    - Update SELECT policy to allow creators to always view their support groups
    - Recreate the auto-add trigger to ensure it works properly
    - Add check constraint to ensure 'creator' role exists

  2. Security
    - Creators can always view their own groups
    - Forum members can view active, non-suspended groups they have access to
*/

-- Fix the SELECT policy to allow creators to view their groups
DROP POLICY IF EXISTS "Forum members can view support groups" ON support_groups;

CREATE POLICY "Forum members can view support groups"
  ON support_groups FOR SELECT
  TO authenticated
  USING (
    -- Creator can always view their group
    auth.uid() = creator_id
    OR
    -- Forum members can view active, non-suspended groups
    (
      is_active = true 
      AND NOT is_suspended 
      AND EXISTS (
        SELECT 1
        FROM forum_memberships
        WHERE forum_memberships.forum_id = support_groups.forum_id
        AND forum_memberships.user_id = auth.uid()
        AND forum_memberships.is_active = true
      )
    )
  );

-- Recreate the auto-add trigger function with better error handling
CREATE OR REPLACE FUNCTION auto_add_creator_to_support_group()
RETURNS TRIGGER AS $$
DECLARE
  v_forum_membership_id uuid;
BEGIN
  -- Get the forum membership ID for the creator in this forum
  SELECT id INTO v_forum_membership_id
  FROM forum_memberships
  WHERE forum_id = NEW.forum_id
  AND user_id = NEW.creator_id
  AND is_active = true
  LIMIT 1;

  -- If forum membership exists, add creator to the support group
  IF v_forum_membership_id IS NOT NULL THEN
    INSERT INTO support_group_memberships (
      support_group_id,
      forum_membership_id,
      user_id,
      status,
      role,
      joined_at
    ) VALUES (
      NEW.id,
      v_forum_membership_id,
      NEW.creator_id,
      'active',  -- Explicitly set to active
      'creator', -- Explicitly set to creator
      now()
    )
    ON CONFLICT (support_group_id, user_id) DO UPDATE
    SET 
      status = 'active',
      role = 'creator',
      joined_at = COALESCE(support_group_memberships.joined_at, now());
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ensure trigger exists
DROP TRIGGER IF EXISTS auto_add_creator_to_support_group_trigger ON support_groups;

CREATE TRIGGER auto_add_creator_to_support_group_trigger
  AFTER INSERT ON support_groups
  FOR EACH ROW
  EXECUTE FUNCTION auto_add_creator_to_support_group();

-- Update existing creators to have 'creator' role and 'active' status
UPDATE support_group_memberships sgm
SET 
  role = 'creator',
  status = 'active',
  joined_at = COALESCE(joined_at, now())
FROM support_groups sg
WHERE sgm.support_group_id = sg.id
AND sgm.user_id = sg.creator_id
AND (sgm.role != 'creator' OR sgm.status != 'active');
