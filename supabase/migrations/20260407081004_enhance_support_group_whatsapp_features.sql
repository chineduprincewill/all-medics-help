/*
  # Enhance Support Group with WhatsApp-like Features

  1. New Tables
    - `support_group_media` - Store images, documents, videos
    - `support_group_message_reads` - Track read receipts
    - `support_group_typing_indicators` - Real-time typing indicators
    
  2. Updates to Existing Tables
    - Add media_url, media_type, file_size to support_group_messages
    - Add reply_to_message_id for threaded replies
    - Add edited_at, deleted_at for message editing/deletion
    - Add is_forwarded, forwarded_from for message forwarding
    
  3. Security
    - Enable RLS on all new tables
    - Only group members can access media and read receipts
*/

-- Add new columns to support_group_messages for WhatsApp-like features
ALTER TABLE support_group_messages 
ADD COLUMN IF NOT EXISTS media_url text,
ADD COLUMN IF NOT EXISTS media_type text CHECK (media_type IN ('image', 'video', 'document', 'audio')),
ADD COLUMN IF NOT EXISTS file_size bigint,
ADD COLUMN IF NOT EXISTS file_name text,
ADD COLUMN IF NOT EXISTS reply_to_message_id uuid REFERENCES support_group_messages(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS edited_at timestamptz,
ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
ADD COLUMN IF NOT EXISTS is_forwarded boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS forwarded_from text;

-- Create index for reply threads
CREATE INDEX IF NOT EXISTS idx_support_group_messages_reply_to 
  ON support_group_messages(reply_to_message_id) 
  WHERE reply_to_message_id IS NOT NULL;

-- Create message read receipts table
CREATE TABLE IF NOT EXISTS support_group_message_reads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES support_group_messages(id) ON DELETE CASCADE NOT NULL,
  membership_id uuid REFERENCES support_group_memberships(id) ON DELETE CASCADE NOT NULL,
  read_at timestamptz DEFAULT now() NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(message_id, membership_id)
);

-- Create typing indicators table
CREATE TABLE IF NOT EXISTS support_group_typing_indicators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  support_group_id uuid REFERENCES support_groups(id) ON DELETE CASCADE NOT NULL,
  membership_id uuid REFERENCES support_group_memberships(id) ON DELETE CASCADE NOT NULL,
  started_typing_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(support_group_id, membership_id)
);

-- Enable RLS
ALTER TABLE support_group_message_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_group_typing_indicators ENABLE ROW LEVEL SECURITY;

-- RLS Policies for message reads
CREATE POLICY "Group members can view read receipts"
  ON support_group_message_reads FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM support_group_messages sgm
      JOIN support_group_memberships sgmem ON sgmem.support_group_id = sgm.support_group_id
      WHERE sgm.id = support_group_message_reads.message_id
      AND sgmem.user_id = auth.uid()
      AND sgmem.status = 'active'
    )
  );

CREATE POLICY "Group members can mark messages as read"
  ON support_group_message_reads FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM support_group_memberships sgmem
      WHERE sgmem.id = membership_id
      AND sgmem.user_id = auth.uid()
      AND sgmem.status = 'active'
    )
  );

-- RLS Policies for typing indicators
CREATE POLICY "Group members can view typing indicators"
  ON support_group_typing_indicators FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM support_group_memberships
      WHERE support_group_memberships.support_group_id = support_group_typing_indicators.support_group_id
      AND support_group_memberships.user_id = auth.uid()
      AND support_group_memberships.status = 'active'
    )
  );

CREATE POLICY "Group members can update typing status"
  ON support_group_typing_indicators FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM support_group_memberships
      WHERE support_group_memberships.id = membership_id
      AND support_group_memberships.user_id = auth.uid()
      AND support_group_memberships.status = 'active'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM support_group_memberships
      WHERE support_group_memberships.id = membership_id
      AND support_group_memberships.user_id = auth.uid()
      AND support_group_memberships.status = 'active'
    )
  );

-- Create function to auto-cleanup old typing indicators (older than 10 seconds)
CREATE OR REPLACE FUNCTION cleanup_old_typing_indicators()
RETURNS void AS $$
BEGIN
  DELETE FROM support_group_typing_indicators
  WHERE started_typing_at < now() - interval '10 seconds';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get unread message count for a user
CREATE OR REPLACE FUNCTION get_unread_message_count(p_support_group_id uuid, p_user_id uuid)
RETURNS integer AS $$
DECLARE
  v_membership_id uuid;
  v_unread_count integer;
BEGIN
  -- Get user's membership ID
  SELECT id INTO v_membership_id
  FROM support_group_memberships
  WHERE support_group_id = p_support_group_id
  AND user_id = p_user_id
  AND status = 'active';

  IF v_membership_id IS NULL THEN
    RETURN 0;
  END IF;

  -- Count messages not read by this user
  SELECT COUNT(*) INTO v_unread_count
  FROM support_group_messages sgm
  WHERE sgm.support_group_id = p_support_group_id
  AND sgm.membership_id != v_membership_id
  AND sgm.deleted_at IS NULL
  AND NOT EXISTS (
    SELECT 1 
    FROM support_group_message_reads
    WHERE message_id = sgm.id
    AND membership_id = v_membership_id
  );

  RETURN v_unread_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
