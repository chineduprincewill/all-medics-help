/*
  # Fix infinite recursion in profiles RLS

  ## Problem
  Querying `profiles` triggers policies that subquery `clinical_workflows`.
  The `clinical_workflows` INSERT policy then subqueries back into `profiles`,
  causing infinite recursion (error 42P17).

  ## Fix
  Replace the two profiles SELECT policies that subquery `clinical_workflows`
  with simpler direct-ownership checks, since the profile fields needed
  (provider_id, patient_id) are directly on those tables and don't require
  cross-checking profiles.

  Also fix the `clinical_workflows` INSERT policy to avoid querying profiles
  by using a security definer function instead.
*/

-- Drop the two profiles SELECT policies that cause the recursion
DROP POLICY IF EXISTS "Patients can view profiles of their workflow providers" ON public.profiles;
DROP POLICY IF EXISTS "Providers can view profiles of their workflow patients" ON public.profiles;

-- Recreate them using a security definer function to break the recursion loop.
-- The function runs as the owner (bypassing RLS on profiles) so Postgres
-- doesn't re-enter profile policy evaluation.
CREATE OR REPLACE FUNCTION public.get_workflow_profile_ids(user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT provider_id FROM clinical_workflows WHERE patient_id = user_id
  UNION
  SELECT patient_id  FROM clinical_workflows WHERE provider_id = user_id;
$$;

CREATE POLICY "Patients can view profiles of their workflow providers"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id IN (SELECT public.get_workflow_profile_ids(auth.uid())));

CREATE POLICY "Providers can view profiles of their workflow patients"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id IN (SELECT public.get_workflow_profile_ids(auth.uid())));

-- Also fix the clinical_workflows INSERT policy which queries profiles directly
-- (the other half of the recursion). Use a security definer function.
CREATE OR REPLACE FUNCTION public.is_verified_healthcare_provider(user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = user_id
      AND role = 'healthcare'
      AND verification_status = 'verified'
  );
$$;

DROP POLICY IF EXISTS "Healthcare providers can create workflows" ON public.clinical_workflows;

CREATE POLICY "Healthcare providers can create workflows"
  ON public.clinical_workflows
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = provider_id
    AND public.is_verified_healthcare_provider(auth.uid())
  );
