-- Allow all healthcare providers (not just verified ones) to view patient health data.
-- The verification gate is appropriate for creating workflows, not for reading PHR data.
-- Uses a SECURITY DEFINER function to avoid recursive RLS on profiles.

CREATE OR REPLACE FUNCTION public.is_healthcare_provider_user()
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

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['vital_signs','medications','symptoms','immunizations','allergies']
  LOOP
    -- Replace the "verified only" policy with one that covers all healthcare providers
    EXECUTE format('DROP POLICY IF EXISTS "provider_select_%s" ON %I', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Healthcare providers can view patient %s" ON %I', tbl, tbl);

    EXECUTE format(
      'CREATE POLICY "provider_select_%s" ON %I
       FOR SELECT TO authenticated
       USING (public.is_healthcare_provider_user())',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Fix the named policies that still have the verification check
DROP POLICY IF EXISTS "Healthcare providers can view patient vital signs" ON vital_signs;
DROP POLICY IF EXISTS "Healthcare providers can view patient medications" ON medications;
DROP POLICY IF EXISTS "Healthcare providers can view patient symptoms" ON symptoms;
DROP POLICY IF EXISTS "Healthcare providers can view patient immunizations" ON immunizations;
DROP POLICY IF EXISTS "Healthcare providers can view patient allergies" ON allergies;