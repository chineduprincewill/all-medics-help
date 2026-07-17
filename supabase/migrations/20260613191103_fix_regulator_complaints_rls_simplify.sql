
-- Simplify the regulator SELECT policy: remove the profiles EXISTS subquery.
-- The regulator_id = auth.uid() check is sufficient — regulator_id is set by
-- admins only, so any user matching it is implicitly the assigned regulator.
-- The profiles subquery was redundant and could silently fail under some RLS paths.

DROP POLICY IF EXISTS "Regulators can view assigned complaints" ON regulatory_complaints;
CREATE POLICY "Regulators can view assigned complaints" ON regulatory_complaints
  FOR SELECT TO authenticated
  USING (regulator_id = auth.uid());

-- Keep the UPDATE policy also simplified for consistency
DROP POLICY IF EXISTS "Regulators can update assigned complaints" ON regulatory_complaints;
CREATE POLICY "Regulators can update assigned complaints" ON regulatory_complaints
  FOR UPDATE TO authenticated
  USING (regulator_id = auth.uid())
  WITH CHECK (regulator_id = auth.uid());
