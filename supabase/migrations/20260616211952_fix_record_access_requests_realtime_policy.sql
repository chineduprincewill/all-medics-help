-- Fix realtime delivery for admin: replace subquery-based policy with JWT app_metadata check
-- Supabase realtime can't reliably evaluate subqueries against other RLS-protected tables,
-- but it CAN read JWT claims directly. Admin roles are already synced to app_metadata.

ALTER TABLE record_access_requests REPLICA IDENTITY FULL;

DROP POLICY IF EXISTS "admin_select_all_access_requests" ON record_access_requests;
DROP POLICY IF EXISTS "admin_update_access_requests" ON record_access_requests;

CREATE POLICY "admin_select_all_access_requests" ON record_access_requests
  FOR SELECT
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'super_admin')
    OR auth.uid() = provider_id
  );

CREATE POLICY "admin_update_access_requests" ON record_access_requests
  FOR UPDATE
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'super_admin')
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'super_admin')
  );