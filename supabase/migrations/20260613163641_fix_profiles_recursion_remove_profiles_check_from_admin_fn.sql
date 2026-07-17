-- Revert is_active_admin() to only check admin_users — no profiles query, no recursion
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
  );
END;
$$;

-- Drop the recursive policy added in the previous migration
DROP POLICY IF EXISTS "Admins can view regulator profiles for escalation" ON profiles;

-- Allow any authenticated user to read regulator profiles.
-- Regulators are public regulatory bodies, not private users.
DROP POLICY IF EXISTS "Any authenticated user can view regulator profiles" ON profiles;
CREATE POLICY "Any authenticated user can view regulator profiles" ON profiles
  FOR SELECT TO authenticated
  USING (role = 'regulator');