/*
  # Update regulatory_complaints complaint_type check constraint

  Replaces the restrictive 5-value check constraint with one that matches
  the full set of complaint types defined in the frontend UI:
  malpractice, negligence, unsafe_product, fraudulent_practice,
  unethical_conduct, facility_safety, medication_error, billing_fraud, other
*/

ALTER TABLE regulatory_complaints
  DROP CONSTRAINT IF EXISTS regulatory_complaints_complaint_type_check;

ALTER TABLE regulatory_complaints
  ADD CONSTRAINT regulatory_complaints_complaint_type_check
  CHECK (complaint_type = ANY (ARRAY[
    'malpractice',
    'negligence',
    'unsafe_product',
    'fraudulent_practice',
    'unethical_conduct',
    'facility_safety',
    'medication_error',
    'billing_fraud',
    'other'
  ]));
