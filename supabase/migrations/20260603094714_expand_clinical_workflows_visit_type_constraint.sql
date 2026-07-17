/*
  # Expand clinical_workflows visit_type check constraint

  ## Problem
  The existing constraint only allowed 5 lowercase/snake_case values, but the
  UI sends human-readable labels ('Consultation', 'General Checkup', etc.).

  ## Change
  Drop the old constraint and replace it with an expanded set that matches
  what the frontend actually sends. Existing rows are unaffected because their
  values are already valid under the new constraint.
*/

ALTER TABLE clinical_workflows
  DROP CONSTRAINT IF EXISTS clinical_workflows_visit_type_check;

ALTER TABLE clinical_workflows
  ADD CONSTRAINT clinical_workflows_visit_type_check
  CHECK (visit_type = ANY (ARRAY[
    'consultation', 'follow_up', 'emergency', 'routine_checkup', 'procedure',
    'Consultation', 'General Checkup', 'Follow-up', 'Emergency',
    'Specialist', 'Lab Test', 'Imaging', 'Procedure'
  ]));
