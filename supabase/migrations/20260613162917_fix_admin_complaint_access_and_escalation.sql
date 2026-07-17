-- 1. Update is_active_admin() to also recognize users with role='admin' in profiles
--    This means Supabase-auth admins don't need an admin_users row
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = auth.uid() AND is_active = true
  ) OR EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$;

-- 2. Insert superadmin with valid role (super_admin passes the check constraint)
INSERT INTO admin_users (id, email, password_hash, role, is_active)
VALUES ('e298b268-8d33-4459-ad68-2ad379cabb52', 'superadmin@allmedicshelp.com', 'supabase-auth-managed', 'super_admin', true)
ON CONFLICT (id) DO UPDATE SET is_active = true, email = EXCLUDED.email;

-- 3. Allow regulators to UPDATE complaints assigned to them
DROP POLICY IF EXISTS "Regulators can update assigned complaints" ON regulatory_complaints;
CREATE POLICY "Regulators can update assigned complaints" ON regulatory_complaints
  FOR UPDATE TO authenticated
  USING (
    regulator_id = auth.uid()
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'regulator')
  )
  WITH CHECK (
    regulator_id = auth.uid()
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'regulator')
  );

-- 4. Allow admins to read regulator profiles for the escalation picker
DROP POLICY IF EXISTS "Admins can view regulator profiles for escalation" ON profiles;
CREATE POLICY "Admins can view regulator profiles for escalation" ON profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR is_active_admin()
    OR (
      role = 'regulator'
      AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'regulator')
    )
  );
