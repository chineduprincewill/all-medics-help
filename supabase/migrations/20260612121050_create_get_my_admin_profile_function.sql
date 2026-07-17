-- A security-definer function that returns the current authenticated user's role and name.
-- Because it runs as the function owner (bypassing RLS), it never returns 0 rows
-- due to policy misfires. Use this from the admin login/layout flow.
CREATE OR REPLACE FUNCTION public.get_my_admin_profile()
RETURNS TABLE (user_role text, full_name text)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT role::text, full_name
  FROM profiles
  WHERE id = auth.uid()
    AND role IN ('admin', 'regulator');
$$;

GRANT EXECUTE ON FUNCTION public.get_my_admin_profile() TO authenticated, anon;
