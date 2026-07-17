/*
  # Add services column to clinical_workflows

  ## Changes
  - Adds a `services` JSONB column to `clinical_workflows` to store the ordered
    list of service steps (name, status, dependencies, form data) for each visit.

  ## Notes
  - Defaults to an empty array so existing rows are unaffected.
  - No RLS changes needed; column is covered by the existing table policies.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clinical_workflows' AND column_name = 'services'
  ) THEN
    ALTER TABLE clinical_workflows ADD COLUMN services jsonb DEFAULT '[]'::jsonb;
  END IF;
END $$;
