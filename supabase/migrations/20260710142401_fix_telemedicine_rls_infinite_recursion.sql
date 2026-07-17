/*
# Fix Telemedicine RLS Infinite Recursion

## Problem
Two mutually-referencing RLS policies cause PostgreSQL to recurse infinitely:

1. `telemedicine_sessions.ts_select_participant` contains:
   `EXISTS (SELECT 1 FROM telemedicine_session_participants WHERE session_id = telemedicine_sessions.id AND user_id = auth.uid())`
   → This query triggers RLS on `telemedicine_session_participants`.

2. `telemedicine_session_participants.select_session_participants` contains:
   `EXISTS (SELECT 1 FROM telemedicine_sessions WHERE id = session_id AND ...)`
   → This query triggers RLS on `telemedicine_sessions`, which re-triggers step 1.

Result: "infinite recursion detected in policy for relation telemedicine_sessions".

The same problem exists in `is_live_note_session_member`, which queries both tables
without SECURITY DEFINER, so it runs subject to RLS and recurses.

A duplicate UPDATE policy (`session_participant_update_recording` and `ts_update_own`)
with the same condition also exists on `telemedicine_sessions`.

## Fix
1. Create SECURITY DEFINER helper functions that bypass RLS when doing cross-table
   lookups, breaking the mutual recursion cycle.
2. Replace all cross-table subqueries in policies with these helper functions.
3. Recreate `is_live_note_session_member` as SECURITY DEFINER.
4. Remove the duplicate UPDATE policy.

## New Functions
- `is_telemedicine_session_owner(uuid)` — SECURITY DEFINER, checks provider_id/patient_id
- `is_telemedicine_extra_participant(uuid)` — SECURITY DEFINER, checks participants table
- `is_live_note_session_member(uuid)` — SECURITY DEFINER, combined check (recreated)

## Security Notes
- SECURITY DEFINER functions run with the function owner's privileges (bypassing the
  caller's RLS), which is intentional here — it allows the policy predicate to query
  related tables without triggering their RLS and recursing.
- The functions still use `auth.uid()` so they remain user-scoped; SECURITY DEFINER
  only bypasses table-level RLS, not the auth.uid() identity check.
- `SET search_path = public` prevents search-path injection.
*/

-- ============================================================
-- Step 1: Create SECURITY DEFINER helper functions
-- ============================================================

-- Checks whether auth.uid() is the provider or patient of a given session.
-- SECURITY DEFINER so it can query telemedicine_sessions without triggering
-- RLS on that table (which would recurse back into telemedicine_session_participants).
CREATE OR REPLACE FUNCTION is_telemedicine_session_owner(p_session_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM telemedicine_sessions
    WHERE id = p_session_id
      AND (provider_id = auth.uid() OR patient_id = auth.uid())
  );
$$;

-- Checks whether auth.uid() appears in telemedicine_session_participants
-- for a given session (i.e. is an invited/extra participant).
-- SECURITY DEFINER so it can query telemedicine_session_participants without
-- triggering RLS on that table (which would recurse back into telemedicine_sessions).
CREATE OR REPLACE FUNCTION is_telemedicine_extra_participant(p_session_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM telemedicine_session_participants
    WHERE session_id = p_session_id
      AND user_id = auth.uid()
  );
$$;

-- Combined membership check: owner (provider/patient) OR extra participant.
-- Used by live notes and any other table that needs to verify session access.
CREATE OR REPLACE FUNCTION is_live_note_session_member(p_session_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT
    is_telemedicine_session_owner(p_session_id)
    OR is_telemedicine_extra_participant(p_session_id);
$$;

-- ============================================================
-- Step 2: Fix telemedicine_sessions policies
-- ============================================================

-- Remove the policy that directly queries telemedicine_session_participants (recursion root).
DROP POLICY IF EXISTS "ts_select_participant" ON telemedicine_sessions;

-- Replace with a SECURITY DEFINER-backed version that bypasses participants RLS.
CREATE POLICY "ts_select_participant"
ON telemedicine_sessions FOR SELECT
TO authenticated
USING (is_telemedicine_extra_participant(id));

-- Remove duplicate UPDATE policy (identical condition to ts_update_own).
DROP POLICY IF EXISTS "session_participant_update_recording" ON telemedicine_sessions;

-- Ensure ts_update_own is clean (drop+recreate for idempotency).
DROP POLICY IF EXISTS "ts_update_own" ON telemedicine_sessions;
CREATE POLICY "ts_update_own"
ON telemedicine_sessions FOR UPDATE
TO authenticated
USING  (auth.uid() = provider_id OR auth.uid() = patient_id)
WITH CHECK (auth.uid() = provider_id OR auth.uid() = patient_id);

-- ============================================================
-- Step 3: Fix telemedicine_session_participants policies
-- ============================================================

-- SELECT: replace direct telemedicine_sessions subquery with SECURITY DEFINER function.
DROP POLICY IF EXISTS "select_session_participants" ON telemedicine_session_participants;
CREATE POLICY "select_session_participants"
ON telemedicine_session_participants FOR SELECT
TO authenticated
USING (
  user_id    = auth.uid()
  OR added_by = auth.uid()
  OR is_telemedicine_session_owner(session_id)
);

-- INSERT: replace direct telemedicine_sessions subquery with SECURITY DEFINER function.
DROP POLICY IF EXISTS "insert_session_participants" ON telemedicine_session_participants;
CREATE POLICY "insert_session_participants"
ON telemedicine_session_participants FOR INSERT
TO authenticated
WITH CHECK (
  -- Provider can add any user to their session
  EXISTS (
    SELECT 1 FROM telemedicine_sessions
    WHERE id = session_id AND provider_id = auth.uid()
  )
  OR
  -- Provider or patient can insert their own participant row (self-join)
  (user_id = auth.uid() AND is_telemedicine_session_owner(session_id))
);
