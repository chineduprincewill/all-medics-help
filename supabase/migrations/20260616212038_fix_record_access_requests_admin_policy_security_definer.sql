-- Fix: use SECURITY DEFINER function so the admin_users subquery in the RLS policy
-- runs with elevated privileges during Supabase realtime event evaluation.
-- Without this, the nested RLS check on admin_users can silently fail and block delivery.

CREATE OR REPLACE FUNCTION is_platform_admin()
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = auth.uid() AND is_active = true
  );
END;
$$;

DROP POLICY IF EXISTS "admin_select_all_access_requests" ON record_access_requests;
DROP POLICY IF EXISTS "admin_update_access_requests" ON record_access_requests;

CREATE POLICY "admin_select_all_access_requests" ON record_access_requests
  FOR SELECT
  USING (is_platform_admin() OR auth.uid() = provider_id);

CREATE POLICY "admin_update_access_requests" ON record_access_requests
  FOR UPDATE
  USING (is_platform_admin())
  WITH CHECK (is_platform_admin());