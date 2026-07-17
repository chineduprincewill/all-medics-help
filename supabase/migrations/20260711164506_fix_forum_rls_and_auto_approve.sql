
-- ── 1. forum_memberships: let users read their own membership regardless of verification ──
DROP POLICY IF EXISTS "Verified users can view forum memberships" ON forum_memberships;
CREATE POLICY "Users can view forum memberships"
  ON forum_memberships FOR SELECT
  TO authenticated
  USING (
    -- own membership
    user_id = auth.uid()
    OR
    -- co-members (same forum)
    EXISTS (
      SELECT 1 FROM forum_memberships fm2
      WHERE fm2.forum_id = forum_memberships.forum_id
        AND fm2.user_id = auth.uid()
        AND fm2.is_active = true
    )
  );

-- ── 2. forum_memberships: allow all authenticated users (customers, healthcare, regulators) to join ──
DROP POLICY IF EXISTS "Verified users can join forums" ON forum_memberships;
CREATE POLICY "Authenticated users can join forums"
  ON forum_memberships FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ── 3. forum_topics: auto-approve on insert, members see own topics ──
-- Members can already view own topics (existing policy covers it).
-- Change the insert policy to set status = 'approved' automatically:
DROP POLICY IF EXISTS "Forum members can create topics" ON forum_topics;
CREATE POLICY "Forum members can create topics"
  ON forum_topics FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id = forum_topics.membership_id
        AND forum_memberships.user_id = auth.uid()
        AND forum_memberships.is_active = true
    )
  );

-- Trigger to auto-approve topics created by members
CREATE OR REPLACE FUNCTION auto_approve_forum_topic()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  NEW.status := 'approved';
  NEW.approved_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_approve_forum_topic ON forum_topics;
CREATE TRIGGER trg_auto_approve_forum_topic
  BEFORE INSERT ON forum_topics
  FOR EACH ROW EXECUTE FUNCTION auto_approve_forum_topic();

-- ── 4. forum_posts: auto-approve on insert ──
CREATE OR REPLACE FUNCTION auto_approve_forum_post()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  NEW.status := 'approved';
  NEW.approved_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_approve_forum_post ON forum_posts;
CREATE TRIGGER trg_auto_approve_forum_post
  BEFORE INSERT ON forum_posts
  FOR EACH ROW EXECUTE FUNCTION auto_approve_forum_post();

-- ── 5. forum_posts UPDATE: add WITH CHECK so pin/delete/edit work ──
DROP POLICY IF EXISTS "Users can update their own posts within time limit" ON forum_posts;
CREATE POLICY "Users can update their own posts within time limit"
  ON forum_posts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id = forum_posts.membership_id
        AND forum_memberships.user_id = auth.uid()
    )
    AND (edit_deadline IS NULL OR edit_deadline > now())
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM forum_memberships
      WHERE forum_memberships.id = forum_posts.membership_id
        AND forum_memberships.user_id = auth.uid()
    )
  );

-- ── 6. Allow any forum member to pin/unpin (not just post owner) ──
-- Members can update any post for pinning purposes (is_pinned, deleted_at are moderation actions)
CREATE POLICY "Forum members can moderate posts (pin/delete)"
  ON forum_posts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM forum_memberships fm
      JOIN forum_topics ft ON ft.id = forum_posts.topic_id
      WHERE fm.forum_id = ft.forum_id
        AND fm.user_id = auth.uid()
        AND fm.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM forum_memberships fm
      JOIN forum_topics ft ON ft.id = forum_posts.topic_id
      WHERE fm.forum_id = ft.forum_id
        AND fm.user_id = auth.uid()
        AND fm.is_active = true
    )
  );

-- ── 7. Make content nullable on forum_posts so media-only posts work ──
ALTER TABLE forum_posts ALTER COLUMN content DROP NOT NULL;

-- ── 8. Auto-approve existing pending posts/topics that were created by members ──
UPDATE forum_topics SET status = 'approved', approved_at = now()
WHERE status = 'pending';

UPDATE forum_posts SET status = 'approved', approved_at = now()
WHERE status = 'pending';
