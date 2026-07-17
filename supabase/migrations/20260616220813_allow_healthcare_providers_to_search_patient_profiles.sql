-- Allow healthcare providers to search and view customer (patient) profiles.
-- Uses a SECURITY DEFINER function to avoid infinite recursion in profiles RLS.

CREATE OR REPLACE FUNCTION public.is_healthcare_user()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role = 'healthcare'
  );
$$;

DROP POLICY IF EXISTS "Healthcare providers can search patient profiles" ON public.profiles;

CREATE POLICY "Healthcare providers can search patient profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    role = 'customer'
    AND public.is_healthcare_user()
  );