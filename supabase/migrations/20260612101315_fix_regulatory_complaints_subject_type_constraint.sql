ALTER TABLE regulatory_complaints DROP CONSTRAINT IF EXISTS regulatory_complaints_subject_type_check;
ALTER TABLE regulatory_complaints ADD CONSTRAINT regulatory_complaints_subject_type_check
  CHECK (subject_type = ANY (ARRAY['healthcare_provider', 'provider', 'product', 'institution', 'transport']));
