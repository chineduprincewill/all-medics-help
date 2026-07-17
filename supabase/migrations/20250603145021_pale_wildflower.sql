-- Drop existing policies
DROP POLICY IF EXISTS "admin_full_access" ON public.profiles;
DROP POLICY IF EXISTS "healthcare_view_patients" ON public.profiles;
DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "view_healthcare_providers" ON public.profiles;
DROP POLICY IF EXISTS "view_own_profile" ON public.profiles;

-- Create base policies for all users
CREATE POLICY "view_own_profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY "update_own_profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Allow viewing healthcare providers
CREATE POLICY "view_healthcare_providers"
ON public.profiles
FOR SELECT
TO authenticated
USING (role = 'healthcare');

-- Allow healthcare providers to view their patients
CREATE POLICY "view_patients"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM appointments
    WHERE (provider_id = auth.uid() AND patient_id = profiles.id)
  )
);

-- Admin access based on user metadata
CREATE POLICY "admin_access"
ON public.profiles
FOR ALL
TO authenticated
USING (
  (auth.jwt() ->> 'role')::text = 'admin'
)
WITH CHECK (
  (auth.jwt() ->> 'role')::text = 'admin'
);