/*
# Add RLS policies for support_group_topics and support_group_posts

## Summary
Adds row-level security policies so that active members of a support group
can read and create topics, and active members can read and create posts
within those topics. Creators may update their own topics and posts.

## Tables affected
- `support_group_topics` — topics within a support group
- `support_group_posts` — chat messages within a support group topic

## Policies added

### support_group_topics
1. SELECT — active members of the group can view all topics
2. INSERT — active members can create topics
3. UPDATE — the membership that created the topic can update it

### support_group_posts
1. SELECT — active members can view all posts in topics belonging to their group
2. INSERT — active members can post in topics belonging to their group
3. UPDATE — the membership that created the post can update it
*/

-- support_group_topics policies
DROP POLICY IF EXISTS "Active members can view topics" ON support_group_topics;
CREATE POLICY "Active members can view topics"
ON support_group_topics FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM support_group_memberships sgm
    WHERE sgm.support_group_id = support_group_topics.support_group_id
      AND sgm.user_id = auth.uid()
      AND sgm.status = 'active'
  )
);

DROP POLICY IF EXISTS "Active members can create topics" ON support_group_topics;
CREATE POLICY "Active members can create topics"
ON support_group_topics FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM support_group_memberships sgm
    WHERE sgm.support_group_id = support_group_topics.support_group_id
      AND sgm.user_id = auth.uid()
      AND sgm.status = 'active'
      AND sgm.id = support_group_topics.membership_id
  )
);

DROP POLICY IF EXISTS "Creators can update their topics" ON support_group_topics;
CREATE POLICY "Creators can update their topics"
ON support_group_topics FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM support_group_memberships sgm
    WHERE sgm.id = support_group_topics.membership_id
      AND sgm.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM support_group_memberships sgm
    WHERE sgm.id = support_group_topics.membership_id
      AND sgm.user_id = auth.uid()
  )
);

-- support_group_posts policies
DROP POLICY IF EXISTS "Active members can view posts" ON support_group_posts;
CREATE POLICY "Active members can view posts"
ON support_group_posts FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM support_group_topics sgt
    JOIN support_group_memberships sgm ON sgm.support_group_id = sgt.support_group_id
    WHERE sgt.id = support_group_posts.topic_id
      AND sgm.user_id = auth.uid()
      AND sgm.status = 'active'
  )
);

DROP POLICY IF EXISTS "Active members can create posts" ON support_group_posts;
CREATE POLICY "Active members can create posts"
ON support_group_posts FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM support_group_topics sgt
    JOIN support_group_memberships sgm ON sgm.support_group_id = sgt.support_group_id
    WHERE sgt.id = support_group_posts.topic_id
      AND sgm.user_id = auth.uid()
      AND sgm.status = 'active'
      AND sgm.id = support_group_posts.membership_id
  )
);

DROP POLICY IF EXISTS "Creators can update their posts" ON support_group_posts;
CREATE POLICY "Creators can update their posts"
ON support_group_posts FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM support_group_memberships sgm
    WHERE sgm.id = support_group_posts.membership_id
      AND sgm.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM support_group_memberships sgm
    WHERE sgm.id = support_group_posts.membership_id
      AND sgm.user_id = auth.uid()
  )
);
