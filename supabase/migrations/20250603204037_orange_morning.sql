-- Drop existing policies
DROP POLICY IF EXISTS "profiles_base_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_access" ON public.profiles;

-- Drop existing functions
DROP FUNCTION IF EXISTS is_admin();
DROP FUNCTION IF EXISTS refresh_session();

-- Create helper function to get user role from JWT
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT COALESCE(current_setting('request.jwt.claims', true)::jsonb->>'role', '');
$$;

-- Create base policies with direct checks
CREATE POLICY "profiles_select"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR                           -- Own profile
  role = 'healthcare' OR                       -- Public healthcare profiles
  auth.uid() IN (                             -- Healthcare providers viewing patients
    SELECT id 
    FROM auth.users 
    WHERE get_user_role() = 'healthcare'
  ) OR
  EXISTS (                                     -- Related through appointments
    SELECT 1 
    FROM appointments 
    WHERE (provider_id = auth.uid() AND patient_id = profiles.id)
    OR (patient_id = auth.uid() AND provider_id = profiles.id)
  ) OR
  get_user_role() = 'admin'                   -- Admin access
);

-- Allow users to update their own profile
CREATE POLICY "profiles_update"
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_role_lookup ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_appointments_relationship ON appointments(provider_id, patient_id);

-- Update statistics
ANALYZE profiles;
ANALYZE appointments;