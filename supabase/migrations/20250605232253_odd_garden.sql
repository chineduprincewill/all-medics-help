-- Drop existing policies and functions
DROP POLICY IF EXISTS "profiles_base_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_appointment_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_access" ON public.profiles;

-- Create safe get_user_role function that avoids recursion
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    current_setting('request.jwt.claims', true)::jsonb->>'role',
    'customer'
  )::text;
$$;

-- Create base policy for viewing profiles
CREATE POLICY "profiles_base_access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR                           -- Own profile
  role = 'healthcare' OR                       -- Public healthcare profiles
  get_user_role() IN ('healthcare', 'regulator', 'admin')  -- Role-based access
);

-- Create separate policy for appointment-based access
CREATE POLICY "profiles_appointment_access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT DISTINCT provider_id FROM appointments WHERE patient_id = auth.uid()
    UNION
    SELECT DISTINCT patient_id FROM appointments WHERE provider_id = auth.uid()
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
CREATE POLICY "profiles_self_insert"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- Create optimized indexes
DROP INDEX IF EXISTS idx_profiles_role;
DROP INDEX IF EXISTS idx_appointments_provider_patient;
DROP INDEX IF EXISTS idx_appointments_patient_provider;

CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_appointments_provider_patient ON appointments(provider_id, patient_id);
CREATE INDEX idx_appointments_patient_provider ON appointments(patient_id, provider_id);

-- Update statistics
ANALYZE profiles;
ANALYZE appointments;