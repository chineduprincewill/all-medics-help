
-- ── 1. Fix infinite recursion in forum_memberships SELECT policy ──────────────
-- The previous policy had EXISTS(SELECT FROM forum_memberships ...) inside its
-- own USING clause, causing infinite recursion. Use a SECURITY DEFINER function
-- to check co-membership without triggering the policy again.

CREATE OR REPLACE FUNCTION is_forum_member(p_forum_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM forum_memberships
    WHERE forum_id = p_forum_id
      AND user_id = auth.uid()
      AND is_active = true
  );
$$;

DROP POLICY IF EXISTS "Users can view forum memberships" ON forum_memberships;
CREATE POLICY "Users can view forum memberships"
  ON forum_memberships FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR is_forum_member(forum_id)
  );

-- ── 2. Fix UPDATE policy missing WITH CHECK ───────────────────────────────────
DROP POLICY IF EXISTS "Users can update their own memberships" ON forum_memberships;
CREATE POLICY "Users can update their own memberships"
  ON forum_memberships FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ── 3. Handle re-join: unique constraint (forum_id, user_id) means a previously
--       left member can't INSERT again. Fix by adding an ON CONFLICT upsert path.
--       We'll create a function that handles the upsert safely.
CREATE OR REPLACE FUNCTION join_forum(
  p_forum_id uuid,
  p_user_id  uuid,
  p_pseudo_name text
)
RETURNS forum_memberships
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result forum_memberships;
BEGIN
  INSERT INTO forum_memberships (forum_id, user_id, pseudo_name, is_active)
  VALUES (p_forum_id, p_user_id, p_pseudo_name, true)
  ON CONFLICT (forum_id, user_id)
  DO UPDATE SET
    is_active    = true,
    pseudo_name  = EXCLUDED.pseudo_name,
    last_active_at = now()
  RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION join_forum(uuid, uuid, text) TO authenticated;
