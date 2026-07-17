-- Remove 'Imaging' from appointment type and clinical_workflow visit_type constraints.

ALTER TABLE public.appointments
  DROP CONSTRAINT IF EXISTS appointments_type_check;

ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_type_check
  CHECK (type = ANY (ARRAY[
    'Consultation',
    'General Checkup',
    'Follow-up',
    'Emergency',
    'Specialist',
    'Lab Test',
    'Procedure'
  ]));

ALTER TABLE public.clinical_workflows
  DROP CONSTRAINT IF EXISTS clinical_workflows_visit_type_check;

ALTER TABLE public.clinical_workflows
  ADD CONSTRAINT clinical_workflows_visit_type_check
  CHECK (visit_type = ANY (ARRAY[
    'consultation', 'follow_up', 'emergency', 'routine_checkup', 'procedure',
    'Consultation', 'General Checkup', 'Follow-up', 'Emergency',
    'Specialist', 'Lab Test', 'Procedure'
  ]));
