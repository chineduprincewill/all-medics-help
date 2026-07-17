-- Fix admin RLS policies to use admin_users table (not profiles.role)
DROP POLICY IF EXISTS "admin_select_all_access_requests" ON record_access_requests;
DROP POLICY IF EXISTS "admin_update_access_requests" ON record_access_requests;

CREATE POLICY "admin_select_all_access_requests" ON record_access_requests
  FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid()));

CREATE POLICY "admin_update_access_requests" ON record_access_requests
  FOR UPDATE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid()));
