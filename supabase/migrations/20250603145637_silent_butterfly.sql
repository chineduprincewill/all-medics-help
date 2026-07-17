-- Drop existing policies
DROP POLICY IF EXISTS "admin_full_access" ON public.profiles;
DROP POLICY IF EXISTS "healthcare_view_patients" ON public.profiles;
DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "view_healthcare_providers" ON public.profiles;
DROP POLICY IF EXISTS "view_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "view_patients" ON public.profiles;
DROP POLICY IF EXISTS "admin_access" ON public.profiles;

-- Create simplified base policies
CREATE POLICY "profiles_base_access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR                              -- Own profile
  role = 'healthcare' OR                          -- Public healthcare profiles
  id IN (                                         -- Related profiles through appointments
    SELECT provider_id FROM appointments 
    WHERE patient_id = auth.uid()
    UNION
    SELECT patient_id FROM appointments 
    WHERE provider_id = auth.uid()
  )
);

-- Allow users to update their own profile
CREATE POLICY "profiles_self_update"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Allow profile creation during registration
CREATE POLICY "profiles_insert"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- Create function to check admin status without recursion
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT COALESCE(current_setting('request.jwt.claims', true)::jsonb->>'role', '') = 'admin';
$$;

-- Admin override policy using the helper function
CREATE POLICY "profiles_admin_access"
ON public.profiles
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Refresh session helper function
CREATE OR REPLACE FUNCTION refresh_session()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Notify the client to refresh their session
  NOTIFY refresh_session;
END;
$$;