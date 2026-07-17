/*
  # Auto-add creator to support group

  1. Changes
    - Create trigger to automatically add creator as 'creator' role member when support group is created
    - Set their status to 'active' and joined_at to now()

  2. Notes
    - This ensures the creator is automatically a member with special privileges
    - The creator gets the 'creator' role, others default to 'member'
*/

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
      'active',
      'creator',
      now()
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS auto_add_creator_to_support_group_trigger ON support_groups;

CREATE TRIGGER auto_add_creator_to_support_group_trigger
  AFTER INSERT ON support_groups
  FOR EACH ROW
  EXECUTE FUNCTION auto_add_creator_to_support_group();
