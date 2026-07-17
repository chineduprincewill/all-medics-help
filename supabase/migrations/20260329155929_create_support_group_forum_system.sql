/*
  # Create Support Group Forum System

  1. New Tables
    - `general_forums` - Admin-created forums for conditions (Arthritis, Diabetes, etc.)
    - `forum_memberships` - Track user membership in general forums with pseudo names
    - `forum_topics` - Discussion topics within forums
    - `forum_posts` - Posts/comments within topics
    - `forum_reports` - User reports for moderation
    - `forum_requests` - User requests for new forums
    - `support_groups` - Peer-led or professional-led support groups
    - `support_group_memberships` - Track membership in support groups
    - `support_group_messages` - Chat messages in support groups
    - `support_group_voice_notes` - Voice note messages with transcripts
    - `support_group_topics` - Discussion topics in support groups
    - `support_group_posts` - Posts in support group discussions
    - `support_relationships` - Treatment supporters and accountability partners
    - `support_group_reports` - Reports of groups to admin

  2. Security
    - Enable RLS on all tables
    - Verified users only can participate
    - Admin has full access for moderation
    - Privacy through pseudo names
*/

-- General Forums Table
CREATE TABLE IF NOT EXISTS general_forums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text NOT NULL,
  mission_statement text NOT NULL,
  icon text,
  color text DEFAULT '#3B82F6',
  is_active boolean DEFAULT true,
  member_count integer DEFAULT 0,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Forum Memberships
CREATE TABLE IF NOT EXISTS forum_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  forum_id uuid NOT NULL REFERENCES general_forums(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pseudo_name text NOT NULL,
  joined_at timestamptz DEFAULT now(),
  is_active boolean DEFAULT true,
  UNIQUE(forum_id, user_id)
);

-- Forum Topics
CREATE TABLE IF NOT EXISTS forum_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  forum_id uuid NOT NULL REFERENCES general_forums(id) ON DELETE CASCADE,
  membership_id uuid NOT NULL REFERENCES forum_memberships(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by uuid REFERENCES profiles(id),
  approved_at timestamptz,
  views integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  edited_at timestamptz
);

-- Forum Posts (Comments/Replies)
CREATE TABLE IF NOT EXISTS forum_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES forum_topics(id) ON DELETE CASCADE,
  membership_id uuid NOT NULL REFERENCES forum_memberships(id) ON DELETE CASCADE,
  parent_post_id uuid REFERENCES forum_posts(id) ON DELETE CASCADE,
  content text NOT NULL,
  is_private boolean DEFAULT false,
  recipient_membership_id uuid REFERENCES forum_memberships(id),
  tagged_memberships uuid[],
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by uuid REFERENCES profiles(id),
  approved_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  edited_at timestamptz,
  edit_deadline timestamptz
);

-- Forum Reports
CREATE TABLE IF NOT EXISTS forum_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  forum_id uuid NOT NULL REFERENCES general_forums(id) ON DELETE CASCADE,
  reporter_membership_id uuid NOT NULL REFERENCES forum_memberships(id),
  reported_membership_id uuid NOT NULL REFERENCES forum_memberships(id),
  reason text NOT NULL,
  details text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'action_taken', 'dismissed')),
  reviewed_by uuid REFERENCES profiles(id),
  reviewed_at timestamptz,
  action_taken text,
  created_at timestamptz DEFAULT now()
);

-- Forum Requests
CREATE TABLE IF NOT EXISTS forum_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  forum_name text NOT NULL,
  description text NOT NULL,
  reason text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES profiles(id),
  reviewed_at timestamptz,
  admin_notes text,
  created_at timestamptz DEFAULT now()
);

-- Support Groups
CREATE TABLE IF NOT EXISTS support_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  forum_id uuid NOT NULL REFERENCES general_forums(id) ON DELETE CASCADE,
  name text NOT NULL,
  group_type text NOT NULL CHECK (group_type IN ('peer_led', 'professional_led')),
  creator_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  targeted_condition text NOT NULL,
  mission_statement text NOT NULL,
  max_size integer NOT NULL CHECK (max_size >= 5 AND max_size <= 15),
  age_min integer,
  age_max integer,
  gender_restriction text CHECK (gender_restriction IN ('male', 'female', 'any')),
  location_country text,
  location_state text,
  location_city text,
  is_active boolean DEFAULT true,
  is_suspended boolean DEFAULT false,
  suspension_reason text,
  suspended_by uuid REFERENCES profiles(id),
  suspended_at timestamptz,
  member_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Support Group Memberships
CREATE TABLE IF NOT EXISTS support_group_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  support_group_id uuid NOT NULL REFERENCES support_groups(id) ON DELETE CASCADE,
  forum_membership_id uuid NOT NULL REFERENCES forum_memberships(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'blocked', 'left')),
  joined_at timestamptz,
  left_at timestamptz,
  blocked_by uuid REFERENCES profiles(id),
  blocked_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(support_group_id, user_id)
);

-- Support Group Messages
CREATE TABLE IF NOT EXISTS support_group_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  support_group_id uuid NOT NULL REFERENCES support_groups(id) ON DELETE CASCADE,
  membership_id uuid NOT NULL REFERENCES support_group_memberships(id) ON DELETE CASCADE,
  message_type text DEFAULT 'text' CHECK (message_type IN ('text', 'voice_note')),
  content text,
  voice_note_url text,
  transcript text,
  original_language text,
  is_private boolean DEFAULT false,
  recipient_membership_id uuid REFERENCES support_group_memberships(id),
  tagged_memberships uuid[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  edited_at timestamptz,
  edit_deadline timestamptz
);

-- Support Group Topics
CREATE TABLE IF NOT EXISTS support_group_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  support_group_id uuid NOT NULL REFERENCES support_groups(id) ON DELETE CASCADE,
  membership_id uuid NOT NULL REFERENCES support_group_memberships(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  views integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  edited_at timestamptz
);

-- Support Group Posts
CREATE TABLE IF NOT EXISTS support_group_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES support_group_topics(id) ON DELETE CASCADE,
  membership_id uuid NOT NULL REFERENCES support_group_memberships(id) ON DELETE CASCADE,
  parent_post_id uuid REFERENCES support_group_posts(id) ON DELETE CASCADE,
  content text NOT NULL,
  is_private boolean DEFAULT false,
  recipient_membership_id uuid REFERENCES support_group_memberships(id),
  tagged_memberships uuid[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  edited_at timestamptz,
  edit_deadline timestamptz
);

-- Support Relationships
CREATE TABLE IF NOT EXISTS support_relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  support_group_id uuid NOT NULL REFERENCES support_groups(id) ON DELETE CASCADE,
  supporter_membership_id uuid NOT NULL REFERENCES support_group_memberships(id) ON DELETE CASCADE,
  supported_membership_id uuid NOT NULL REFERENCES support_group_memberships(id) ON DELETE CASCADE,
  relationship_type text NOT NULL CHECK (relationship_type IN ('treatment_supporter', 'accountability_partner')),
  created_by uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  UNIQUE(support_group_id, supporter_membership_id, supported_membership_id, relationship_type)
);

-- Support Group Reports
CREATE TABLE IF NOT EXISTS support_group_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  support_group_id uuid NOT NULL REFERENCES support_groups(id) ON DELETE CASCADE,
  reporter_membership_id uuid NOT NULL REFERENCES support_group_memberships(id),
  reason text NOT NULL,
  details text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'action_taken', 'dismissed')),
  reviewed_by uuid REFERENCES profiles(id),
  reviewed_at timestamptz,
  action_taken text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE general_forums ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_group_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_group_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_group_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_group_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_group_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for general_forums
CREATE POLICY "Anyone can view active forums"
  ON general_forums FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admins can manage forums"
  ON general_forums FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- RLS Policies for forum_memberships
CREATE POLICY "Verified users can view forum memberships"
  ON forum_memberships FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Verified users can join forums"
  ON forum_memberships FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
      AND profiles.role IN ('customer', 'healthcare')
    )
  );

CREATE POLICY "Users can update their own memberships"
  ON forum_memberships FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for forum_topics
CREATE POLICY "Forum members can view approved topics"
  ON forum_topics FOR SELECT
  TO authenticated
  USING (
    status = 'approved'
    OR EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id = membership_id
      AND forum_memberships.user_id = auth.uid()
    )
  );

CREATE POLICY "Forum members can create topics"
  ON forum_topics FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id = membership_id
      AND forum_memberships.user_id = auth.uid()
      AND forum_memberships.is_active = true
    )
  );

CREATE POLICY "Admins can manage all topics"
  ON forum_topics FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- RLS Policies for forum_posts
CREATE POLICY "Forum members can view approved posts"
  ON forum_posts FOR SELECT
  TO authenticated
  USING (
    (status = 'approved' AND is_private = false)
    OR (is_private = true AND EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id IN (membership_id, recipient_membership_id)
      AND forum_memberships.user_id = auth.uid()
    ))
    OR EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id = membership_id
      AND forum_memberships.user_id = auth.uid()
    )
  );

CREATE POLICY "Forum members can create posts"
  ON forum_posts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id = membership_id
      AND forum_memberships.user_id = auth.uid()
      AND forum_memberships.is_active = true
    )
  );

CREATE POLICY "Users can update their own posts within time limit"
  ON forum_posts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id = membership_id
      AND forum_memberships.user_id = auth.uid()
    )
    AND (edit_deadline IS NULL OR edit_deadline > now())
  );

-- RLS Policies for support_groups
CREATE POLICY "Forum members can view support groups"
  ON support_groups FOR SELECT
  TO authenticated
  USING (
    is_active = true
    AND NOT is_suspended
    AND EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.forum_id = support_groups.forum_id
      AND forum_memberships.user_id = auth.uid()
      AND forum_memberships.is_active = true
    )
  );

CREATE POLICY "Verified users can create support groups"
  ON support_groups FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = creator_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
      AND profiles.role IN ('customer', 'healthcare')
    )
  );

CREATE POLICY "Creators can update their groups"
  ON support_groups FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id OR EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

-- RLS Policies for support_group_memberships
CREATE POLICY "Group members can view memberships"
  ON support_group_memberships FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM support_group_memberships sgm
      WHERE sgm.support_group_id = support_group_memberships.support_group_id
      AND sgm.user_id = auth.uid()
      AND sgm.status = 'active'
    )
  );

CREATE POLICY "Users can request to join groups"
  ON support_group_memberships FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Members can update their own membership"
  ON support_group_memberships FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM support_groups
      WHERE support_groups.id = support_group_id
      AND support_groups.creator_id = auth.uid()
    )
  );

-- RLS Policies for support_group_messages
CREATE POLICY "Active members can view messages"
  ON support_group_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM support_group_memberships
      WHERE support_group_memberships.support_group_id = support_group_messages.support_group_id
      AND support_group_memberships.user_id = auth.uid()
      AND support_group_memberships.status = 'active'
    )
    AND (
      is_private = false
      OR EXISTS (
        SELECT 1 FROM support_group_memberships
        WHERE support_group_memberships.id IN (membership_id, recipient_membership_id)
        AND support_group_memberships.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Active members can send messages"
  ON support_group_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM support_group_memberships
      WHERE support_group_memberships.id = membership_id
      AND support_group_memberships.user_id = auth.uid()
      AND support_group_memberships.status = 'active'
    )
  );

CREATE POLICY "Users can edit their messages within time limit"
  ON support_group_messages FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM support_group_memberships
      WHERE support_group_memberships.id = membership_id
      AND support_group_memberships.user_id = auth.uid()
    )
    AND (edit_deadline IS NULL OR edit_deadline > now())
  );

-- Create indexes for performance
CREATE INDEX idx_forum_memberships_user ON forum_memberships(user_id);
CREATE INDEX idx_forum_memberships_forum ON forum_memberships(forum_id);
CREATE INDEX idx_forum_topics_forum ON forum_topics(forum_id);
CREATE INDEX idx_forum_topics_status ON forum_topics(status);
CREATE INDEX idx_forum_posts_topic ON forum_posts(topic_id);
CREATE INDEX idx_support_groups_forum ON support_groups(forum_id);
CREATE INDEX idx_support_group_memberships_group ON support_group_memberships(support_group_id);
CREATE INDEX idx_support_group_memberships_user ON support_group_memberships(user_id);
CREATE INDEX idx_support_group_messages_group ON support_group_messages(support_group_id);

-- Create function to update member counts
CREATE OR REPLACE FUNCTION update_forum_member_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE general_forums
  SET member_count = (
    SELECT COUNT(*) FROM forum_memberships
    WHERE forum_id = COALESCE(NEW.forum_id, OLD.forum_id)
    AND is_active = true
  )
  WHERE id = COALESCE(NEW.forum_id, OLD.forum_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER update_forum_member_count_trigger
  AFTER INSERT OR UPDATE OR DELETE ON forum_memberships
  FOR EACH ROW
  EXECUTE FUNCTION update_forum_member_count();

CREATE OR REPLACE FUNCTION update_support_group_member_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE support_groups
  SET member_count = (
    SELECT COUNT(*) FROM support_group_memberships
    WHERE support_group_id = COALESCE(NEW.support_group_id, OLD.support_group_id)
    AND status = 'active'
  )
  WHERE id = COALESCE(NEW.support_group_id, OLD.support_group_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER update_support_group_member_count_trigger
  AFTER INSERT OR UPDATE OR DELETE ON support_group_memberships
  FOR EACH ROW
  EXECUTE FUNCTION update_support_group_member_count();

-- Seed initial general forums
INSERT INTO general_forums (name, slug, description, mission_statement, icon, color) VALUES
  ('Arthritis', 'arthritis', 'Support for people living with arthritis and joint conditions', 'Empowering individuals with arthritis to live full, active lives through shared experiences and practical support.', '🦴', '#F59E0B'),
  ('Autism', 'autism', 'Community for autism spectrum individuals and families', 'Creating an inclusive space for autistic individuals and their families to connect, learn, and thrive together.', '🧩', '#8B5CF6'),
  ('Cancer', 'cancer', 'Support network for cancer patients and survivors', 'Providing hope, strength, and community for those affected by cancer through every stage of their journey.', '🎗️', '#EC4899'),
  ('Diabetes', 'diabetes', 'Managing diabetes together through support and education', 'Supporting people with diabetes to live healthy, balanced lives through knowledge sharing and mutual encouragement.', '💉', '#10B981'),
  ('Hypertension', 'hypertension', 'Blood pressure management and cardiovascular health', 'Promoting heart health and blood pressure control through lifestyle support and medical adherence.', '❤️', '#EF4444'),
  ('HIV', 'hiv', 'Living positively with HIV/AIDS', 'Breaking stigma and building community for people living with HIV through compassion and education.', '🔴', '#DC2626'),
  ('Malnutrition', 'malnutrition', 'Nutrition support and healthy eating guidance', 'Helping individuals achieve optimal nutrition and healthy relationships with food.', '🥗', '#84CC16'),
  ('Mental Health', 'mental-health', 'Mental wellness and psychological support', 'Fostering mental wellness through peer support, understanding, and breaking down mental health stigma.', '🧠', '#6366F1'),
  ('Obesity', 'obesity', 'Weight management and healthy lifestyle support', 'Supporting sustainable weight management and healthy living through community and encouragement.', '⚖️', '#F97316'),
  ('Reproductive Health', 'reproductive-health', 'Womens and mens reproductive health support', 'Providing confidential support for all reproductive health matters in a safe, judgment-free space.', '🌸', '#DB2777')
ON CONFLICT (slug) DO NOTHING;