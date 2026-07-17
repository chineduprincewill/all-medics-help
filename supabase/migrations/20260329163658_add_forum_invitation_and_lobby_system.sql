/*
  # Add Forum Invitation and Lobby System

  1. New Tables
    - `support_group_invitations` - Invitations to join support groups
    - `support_group_lobby_messages` - Messages in the lobby/waiting room
    - `forum_reactions` - Reactions to posts
    - `support_group_reactions` - Reactions to messages

  2. Changes
    - Add notification preferences to memberships
    - Add last_read_at to track read status
    - Add reaction counts to posts and messages

  3. Security
    - Enable RLS on all tables
    - Only group members can send invitations
    - Invited users can see lobby messages
*/

-- Support Group Invitations
CREATE TABLE IF NOT EXISTS support_group_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  support_group_id uuid NOT NULL REFERENCES support_groups(id) ON DELETE CASCADE,
  inviter_membership_id uuid NOT NULL REFERENCES support_group_memberships(id) ON DELETE CASCADE,
  invitee_user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  invitee_forum_membership_id uuid REFERENCES forum_memberships(id),
  message text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
  expires_at timestamptz DEFAULT (now() + interval '7 days'),
  responded_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(support_group_id, invitee_user_id)
);

-- Support Group Lobby Messages (for pending members to introduce themselves)
CREATE TABLE IF NOT EXISTS support_group_lobby_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  support_group_id uuid NOT NULL REFERENCES support_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  forum_membership_id uuid NOT NULL REFERENCES forum_memberships(id) ON DELETE CASCADE,
  message text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Forum Reactions (likes, hearts, etc.)
CREATE TABLE IF NOT EXISTS forum_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES forum_posts(id) ON DELETE CASCADE,
  topic_id uuid REFERENCES forum_topics(id) ON DELETE CASCADE,
  membership_id uuid NOT NULL REFERENCES forum_memberships(id) ON DELETE CASCADE,
  reaction_type text NOT NULL CHECK (reaction_type IN ('like', 'heart', 'support', 'helpful', 'celebrate')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(post_id, membership_id, reaction_type),
  UNIQUE(topic_id, membership_id, reaction_type),
  CHECK ((post_id IS NOT NULL AND topic_id IS NULL) OR (post_id IS NULL AND topic_id IS NOT NULL))
);

-- Support Group Reactions
CREATE TABLE IF NOT EXISTS support_group_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES support_group_messages(id) ON DELETE CASCADE,
  topic_id uuid REFERENCES support_group_topics(id) ON DELETE CASCADE,
  post_id uuid REFERENCES support_group_posts(id) ON DELETE CASCADE,
  membership_id uuid NOT NULL REFERENCES support_group_memberships(id) ON DELETE CASCADE,
  reaction_type text NOT NULL CHECK (reaction_type IN ('like', 'heart', 'support', 'helpful', 'celebrate')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(message_id, membership_id, reaction_type),
  UNIQUE(topic_id, membership_id, reaction_type),
  UNIQUE(post_id, membership_id, reaction_type),
  CHECK (
    (message_id IS NOT NULL AND topic_id IS NULL AND post_id IS NULL) OR
    (message_id IS NULL AND topic_id IS NOT NULL AND post_id IS NULL) OR
    (message_id IS NULL AND topic_id IS NULL AND post_id IS NOT NULL)
  )
);

-- Add columns to memberships for tracking
ALTER TABLE forum_memberships
ADD COLUMN IF NOT EXISTS last_active_at timestamptz DEFAULT now(),
ADD COLUMN IF NOT EXISTS notification_preferences jsonb DEFAULT '{"email": true, "in_app": true}'::jsonb;

ALTER TABLE support_group_memberships
ADD COLUMN IF NOT EXISTS last_read_at timestamptz DEFAULT now(),
ADD COLUMN IF NOT EXISTS notification_preferences jsonb DEFAULT '{"email": true, "in_app": true}'::jsonb;

-- Add reaction counts
ALTER TABLE forum_posts
ADD COLUMN IF NOT EXISTS reaction_count integer DEFAULT 0;

ALTER TABLE forum_topics
ADD COLUMN IF NOT EXISTS reaction_count integer DEFAULT 0;

ALTER TABLE support_group_messages
ADD COLUMN IF NOT EXISTS reaction_count integer DEFAULT 0;

ALTER TABLE support_group_posts
ADD COLUMN IF NOT EXISTS reaction_count integer DEFAULT 0;

ALTER TABLE support_group_topics
ADD COLUMN IF NOT EXISTS reaction_count integer DEFAULT 0;

-- Enable RLS
ALTER TABLE support_group_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_group_lobby_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_group_reactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for support_group_invitations
CREATE POLICY "Users can view their own invitations"
  ON support_group_invitations FOR SELECT
  TO authenticated
  USING (invitee_user_id = auth.uid());

CREATE POLICY "Group members can create invitations"
  ON support_group_invitations FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM support_group_memberships sgm
      WHERE sgm.id = inviter_membership_id
      AND sgm.user_id = auth.uid()
      AND sgm.status = 'active'
    )
  );

CREATE POLICY "Invitees can update their invitations"
  ON support_group_invitations FOR UPDATE
  TO authenticated
  USING (invitee_user_id = auth.uid());

CREATE POLICY "Group members can view invitations"
  ON support_group_invitations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM support_group_memberships sgm
      WHERE sgm.support_group_id = support_group_invitations.support_group_id
      AND sgm.user_id = auth.uid()
      AND sgm.status = 'active'
    )
  );

-- RLS Policies for support_group_lobby_messages
CREATE POLICY "Users can create lobby messages"
  ON support_group_lobby_messages FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Group members can view lobby messages"
  ON support_group_lobby_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM support_group_memberships sgm
      WHERE sgm.support_group_id = support_group_lobby_messages.support_group_id
      AND sgm.user_id = auth.uid()
      AND sgm.status IN ('active', 'pending')
    )
  );

CREATE POLICY "Invited users can view lobby messages"
  ON support_group_lobby_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM support_group_invitations sgi
      WHERE sgi.support_group_id = support_group_lobby_messages.support_group_id
      AND sgi.invitee_user_id = auth.uid()
      AND sgi.status = 'pending'
    )
  );

-- RLS Policies for forum_reactions
CREATE POLICY "Users can create their own reactions"
  ON forum_reactions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM forum_memberships fm
      WHERE fm.id = membership_id
      AND fm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own reactions"
  ON forum_reactions FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM forum_memberships fm
      WHERE fm.id = membership_id
      AND fm.user_id = auth.uid()
    )
  );

CREATE POLICY "Forum members can view reactions"
  ON forum_reactions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM forum_memberships fm
      JOIN forum_topics ft ON (ft.id = forum_reactions.topic_id OR ft.id IN (
        SELECT topic_id FROM forum_posts WHERE id = forum_reactions.post_id
      ))
      WHERE fm.forum_id = ft.forum_id
      AND fm.user_id = auth.uid()
    )
  );

-- RLS Policies for support_group_reactions
CREATE POLICY "Group members can create reactions"
  ON support_group_reactions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM support_group_memberships sgm
      WHERE sgm.id = membership_id
      AND sgm.user_id = auth.uid()
      AND sgm.status = 'active'
    )
  );

CREATE POLICY "Group members can delete their reactions"
  ON support_group_reactions FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM support_group_memberships sgm
      WHERE sgm.id = membership_id
      AND sgm.user_id = auth.uid()
    )
  );

CREATE POLICY "Group members can view reactions"
  ON support_group_reactions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM support_group_memberships sgm
      JOIN (
        SELECT support_group_id FROM support_group_messages WHERE id = support_group_reactions.message_id
        UNION
        SELECT support_group_id FROM support_group_topics WHERE id = support_group_reactions.topic_id
        UNION
        SELECT sgt.support_group_id FROM support_group_posts sgp
        JOIN support_group_topics sgt ON sgt.id = sgp.topic_id
        WHERE sgp.id = support_group_reactions.post_id
      ) source ON source.support_group_id = sgm.support_group_id
      WHERE sgm.user_id = auth.uid()
      AND sgm.status = 'active'
    )
  );

-- Function to update reaction counts
CREATE OR REPLACE FUNCTION update_reaction_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_TABLE_NAME = 'forum_reactions' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.post_id IS NOT NULL THEN
        UPDATE forum_posts SET reaction_count = reaction_count + 1 WHERE id = NEW.post_id;
      ELSIF NEW.topic_id IS NOT NULL THEN
        UPDATE forum_topics SET reaction_count = reaction_count + 1 WHERE id = NEW.topic_id;
      END IF;
    ELSIF TG_OP = 'DELETE' THEN
      IF OLD.post_id IS NOT NULL THEN
        UPDATE forum_posts SET reaction_count = reaction_count - 1 WHERE id = OLD.post_id;
      ELSIF OLD.topic_id IS NOT NULL THEN
        UPDATE forum_topics SET reaction_count = reaction_count - 1 WHERE id = OLD.topic_id;
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME = 'support_group_reactions' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.message_id IS NOT NULL THEN
        UPDATE support_group_messages SET reaction_count = reaction_count + 1 WHERE id = NEW.message_id;
      ELSIF NEW.post_id IS NOT NULL THEN
        UPDATE support_group_posts SET reaction_count = reaction_count + 1 WHERE id = NEW.post_id;
      ELSIF NEW.topic_id IS NOT NULL THEN
        UPDATE support_group_topics SET reaction_count = reaction_count + 1 WHERE id = NEW.topic_id;
      END IF;
    ELSIF TG_OP = 'DELETE' THEN
      IF OLD.message_id IS NOT NULL THEN
        UPDATE support_group_messages SET reaction_count = reaction_count - 1 WHERE id = OLD.message_id;
      ELSIF OLD.post_id IS NOT NULL THEN
        UPDATE support_group_posts SET reaction_count = reaction_count - 1 WHERE id = OLD.post_id;
      ELSIF OLD.topic_id IS NOT NULL THEN
        UPDATE support_group_topics SET reaction_count = reaction_count - 1 WHERE id = OLD.topic_id;
      END IF;
    END IF;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Triggers for reaction counts
DROP TRIGGER IF EXISTS forum_reactions_count_trigger ON forum_reactions;
CREATE TRIGGER forum_reactions_count_trigger
  AFTER INSERT OR DELETE ON forum_reactions
  FOR EACH ROW EXECUTE FUNCTION update_reaction_count();

DROP TRIGGER IF EXISTS support_group_reactions_count_trigger ON support_group_reactions;
CREATE TRIGGER support_group_reactions_count_trigger
  AFTER INSERT OR DELETE ON support_group_reactions
  FOR EACH ROW EXECUTE FUNCTION update_reaction_count();