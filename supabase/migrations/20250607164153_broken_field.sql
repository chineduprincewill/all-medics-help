/*
  # Add Specializations Data

  This migration adds more detailed specialization data to the specializations table.
*/

-- Insert more detailed specializations
INSERT INTO specializations (name, category) VALUES
  -- Medical Specialties
  ('General Practice', 'Primary Care'),
  ('Family Medicine', 'Primary Care'),
  ('Internal Medicine', 'Primary Care'),
  ('Pediatrics', 'Primary Care'),
  ('Obstetrics and Gynecology', 'Specialty Care'),
  ('Cardiology', 'Specialty Care'),
  ('Dermatology', 'Specialty Care'),
  ('Endocrinology', 'Specialty Care'),
  ('Gastroenterology', 'Specialty Care'),
  ('Hematology', 'Specialty Care'),
  ('Infectious Disease', 'Specialty Care'),
  ('Nephrology', 'Specialty Care'),
  ('Neurology', 'Specialty Care'),
  ('Oncology', 'Specialty Care'),
  ('Ophthalmology', 'Specialty Care'),
  ('Orthopedics', 'Specialty Care'),
  ('Otolaryngology', 'Specialty Care'),
  ('Psychiatry', 'Mental Health'),
  ('Pulmonology', 'Specialty Care'),
  ('Rheumatology', 'Specialty Care'),
  ('Urology', 'Specialty Care'),
  
  -- Surgical Specialties
  ('General Surgery', 'Surgery'),
  ('Cardiothoracic Surgery', 'Surgery'),
  ('Neurosurgery', 'Surgery'),
  ('Plastic Surgery', 'Surgery'),
  ('Vascular Surgery', 'Surgery'),
  
  -- Nursing Specialties
  ('Registered Nurse', 'Nursing'),
  ('Nurse Practitioner', 'Nursing'),
  ('Clinical Nurse Specialist', 'Nursing'),
  ('Certified Nurse Midwife', 'Nursing'),
  ('Certified Registered Nurse Anesthetist', 'Nursing'),
  ('Licensed Practical Nurse', 'Nursing'),
  
  -- Pharmacy Specialties
  ('Clinical Pharmacy', 'Pharmaceutical'),
  ('Community Pharmacy', 'Pharmaceutical'),
  ('Hospital Pharmacy', 'Pharmaceutical'),
  ('Industrial Pharmacy', 'Pharmaceutical'),
  ('Regulatory Pharmacy', 'Pharmaceutical'),
  
  -- Diagnostic Specialties
  ('Radiology', 'Diagnostics'),
  ('Pathology', 'Diagnostics'),
  ('Medical Laboratory Science', 'Diagnostics'),
  ('Nuclear Medicine', 'Diagnostics'),
  ('Ultrasonography', 'Diagnostics'),
  
  -- Therapy Specialties
  ('Physical Therapy', 'Therapy'),
  ('Occupational Therapy', 'Therapy'),
  ('Speech Therapy', 'Therapy'),
  ('Respiratory Therapy', 'Therapy'),
  ('Massage Therapy', 'Therapy'),
  
  -- Other Healthcare Specialties
  ('Dentistry', 'Dental'),
  ('Optometry', 'Vision Care'),
  ('Audiology', 'Hearing Care'),
  ('Nutrition', 'Nutrition'),
  ('Chiropractic', 'Alternative Medicine'),
  ('Acupuncture', 'Alternative Medicine'),
  ('Homeopathy', 'Alternative Medicine'),
  ('Naturopathy', 'Alternative Medicine'),
  ('Osteopathy', 'Alternative Medicine'),
  
  -- Healthcare Administration
  ('Hospital Administration', 'Administration'),
  ('Health Policy', 'Administration'),
  ('Healthcare Management', 'Administration'),
  ('Public Health', 'Administration'),
  ('Health Informatics', 'Administration')
ON CONFLICT (name, category) DO NOTHING;

-- Update statistics
ANALYZE specializations;