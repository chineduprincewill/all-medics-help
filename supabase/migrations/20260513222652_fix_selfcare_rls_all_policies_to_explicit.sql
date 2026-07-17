/*
  # Fix Self-Care Dashboard RLS policies

  Replaces ALL-command policies on vital_signs, symptoms, immunizations, and lab_results
  with explicit per-command policies (SELECT, INSERT, UPDATE, DELETE).

  This resolves ambiguity where an ALL policy's USING clause could interfere with
  INSERT operations in certain Postgres versions.

  Also adds a user SELECT policy for lab_results to allow customers to view their
  own lab results (previously only an ALL policy covered this).
*/

-- ============================================================
-- vital_signs
-- ============================================================
DROP POLICY IF EXISTS "Users can manage own vital signs" ON vital_signs;

CREATE POLICY "Users can select own vital signs"
  ON vital_signs FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own vital signs"
  ON vital_signs FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own vital signs"
  ON vital_signs FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own vital signs"
  ON vital_signs FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- ============================================================
-- symptoms
-- ============================================================
DROP POLICY IF EXISTS "Users can manage own symptoms" ON symptoms;

CREATE POLICY "Users can select own symptoms"
  ON symptoms FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own symptoms"
  ON symptoms FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own symptoms"
  ON symptoms FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own symptoms"
  ON symptoms FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- ============================================================
-- immunizations
-- ============================================================
DROP POLICY IF EXISTS "Users can manage own immunizations" ON immunizations;

CREATE POLICY "Users can select own immunizations"
  ON immunizations FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own immunizations"
  ON immunizations FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own immunizations"
  ON immunizations FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own immunizations"
  ON immunizations FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- ============================================================
-- allergies
-- ============================================================
DROP POLICY IF EXISTS "Users can manage own allergies" ON allergies;

CREATE POLICY "Users can select own allergies"
  ON allergies FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own allergies"
  ON allergies FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own allergies"
  ON allergies FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own allergies"
  ON allergies FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- ============================================================
-- lab_results: replace ALL policy, keep provider policies
-- ============================================================
DROP POLICY IF EXISTS "Users can manage own lab results" ON lab_results;

CREATE POLICY "Users can select own lab results"
  ON lab_results FOR SELECT TO authenticated
  USING (user_id = auth.uid());
