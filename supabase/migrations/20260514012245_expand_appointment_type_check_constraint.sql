/*
  # Expand appointment type check constraint

  The existing constraint only allows 5 types. The appointment modal now
  offers 8 types so we drop and recreate the constraint to include the
  new values: Lab Test, Imaging, Procedure.
*/

ALTER TABLE public.appointments
  DROP CONSTRAINT IF EXISTS appointments_type_check;

ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_type_check
  CHECK (type = ANY (ARRAY[
    'General Checkup',
    'Follow-up',
    'Consultation',
    'Emergency',
    'Specialist',
    'Lab Test',
    'Imaging',
    'Procedure'
  ]));
