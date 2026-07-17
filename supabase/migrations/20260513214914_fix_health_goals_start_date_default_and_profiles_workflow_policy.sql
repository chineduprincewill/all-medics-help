/*
  # Fix health_goals, clinical_workflows, and profiles RLS

  1. health_goals
     - Add DEFAULT CURRENT_DATE to start_date so inserts without it succeed

  2. profiles
     - Add policy so healthcare providers can read profiles of their patients
       (needed for the clinical_workflows JOIN on patient_id → profiles)
     - Add policy so patients can read profiles of their providers
       (needed for the same JOIN when the patient queries their own workflows)
*/

-- 1. Give start_date a sensible default so the component insert doesn't fail
ALTER TABLE health_goals ALTER COLUMN start_date SET DEFAULT CURRENT_DATE;

-- 2. Allow providers to read profiles of patients linked via clinical_workflows
CREATE POLICY "Providers can view profiles of their workflow patients"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT patient_id FROM clinical_workflows WHERE provider_id = auth.uid()
    )
  );

-- 3. Allow patients to view profiles of providers linked via clinical_workflows
CREATE POLICY "Patients can view profiles of their workflow providers"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT provider_id FROM clinical_workflows WHERE patient_id = auth.uid()
    )
  );
