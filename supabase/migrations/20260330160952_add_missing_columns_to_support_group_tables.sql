/*
  # Add missing columns to support group tables

  1. Changes
    - Add `last_read_at` column to support_group_memberships if not exists
    - Add `notification_preferences` column to support_group_memberships if not exists
    - Add `reaction_count` column to support_group_messages if not exists
    - Create message_reactions table for tracking individual reactions

  2. Notes
    - Ensures all expected columns exist for the frontend
*/

-- Add missing columns to support_group_memberships
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'support_group_memberships' AND column_name = 'last_read_at'
  ) THEN
    ALTER TABLE support_group_memberships 
    ADD COLUMN last_read_at timestamptz DEFAULT now();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'support_group_memberships' AND column_name = 'notification_preferences'
  ) THEN
    ALTER TABLE support_group_memberships 
    ADD COLUMN notification_preferences jsonb DEFAULT '{"email": true, "in_app": true}'::jsonb;
  END IF;
END $$;

-- Add reaction_count to support_group_messages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'support_group_messages' AND column_name = 'reaction_count'
  ) THEN
    ALTER TABLE support_group_messages 
    ADD COLUMN reaction_count integer DEFAULT 0;
  END IF;
END $$;

-- Create message_reactions table
CREATE TABLE IF NOT EXISTS support_group_message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES support_group_messages(id) ON DELETE CASCADE,
  membership_id uuid NOT NULL REFERENCES support_group_memberships(id) ON DELETE CASCADE,
  reaction_type text NOT NULL CHECK (reaction_type IN ('heart', 'support', 'thanks', 'celebrate')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(message_id, membership_id, reaction_type)
);

ALTER TABLE support_group_message_reactions ENABLE ROW LEVEL SECURITY;

-- RLS for message reactions
CREATE POLICY "Group members can view reactions"
  ON support_group_message_reactions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM support_group_messages sgm
      JOIN support_group_memberships sgm2 ON sgm2.support_group_id = sgm.support_group_id
      WHERE sgm.id = message_id
      AND sgm2.user_id = auth.uid()
      AND sgm2.status = 'active'
    )
  );

CREATE POLICY "Group members can add reactions"
  ON support_group_message_reactions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM support_group_memberships
      WHERE id = membership_id
      AND user_id = auth.uid()
      AND status = 'active'
    )
  );

CREATE POLICY "Users can remove their own reactions"
  ON support_group_message_reactions FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM support_group_memberships
      WHERE id = membership_id
      AND user_id = auth.uid()
    )
  );

-- Create function to update reaction count
CREATE OR REPLACE FUNCTION update_message_reaction_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE support_group_messages
  SET reaction_count = (
    SELECT COUNT(*) FROM support_group_message_reactions
    WHERE message_id = COALESCE(NEW.message_id, OLD.message_id)
  )
  WHERE id = COALESCE(NEW.message_id, OLD.message_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS update_message_reaction_count_trigger ON support_group_message_reactions;

CREATE TRIGGER update_message_reaction_count_trigger
  AFTER INSERT OR DELETE ON support_group_message_reactions
  FOR EACH ROW
  EXECUTE FUNCTION update_message_reaction_count();

-- Create index
CREATE INDEX IF NOT EXISTS idx_message_reactions_message ON support_group_message_reactions(message_id);
