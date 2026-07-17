-- Drop existing policies and functions
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
DROP FUNCTION IF EXISTS get_user_role();

-- Create simplified flat policies without recursion
CREATE POLICY "profiles_select"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR                           -- Own profile
  role = 'healthcare' OR                       -- Public healthcare profiles
  (auth.jwt() ->> 'role')::text = 'admin'     -- Admin access
);

CREATE POLICY "profiles_update"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_insert"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- Create separate policy for appointment-based access
CREATE POLICY "profiles_appointment_access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
    UNION
    SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
  )
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_appointments_provider_patient ON appointments(provider_id, patient_id);

-- Update statistics
ANALYZE profiles;
ANALYZE appointments;