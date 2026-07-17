/*
  # Add role column to support_group_memberships

  1. Changes
    - Add `role` column to `support_group_memberships` table
    - Default role is 'member'
    - Creator of groups get 'creator' role

  2. Notes
    - Roles: creator, moderator, member
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'support_group_memberships' AND column_name = 'role'
  ) THEN
    ALTER TABLE support_group_memberships 
    ADD COLUMN role text DEFAULT 'member' CHECK (role IN ('creator', 'moderator', 'member'));
  END IF;
END $$;
