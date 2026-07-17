/*
  # Add Specializations Data

  This migration adds the specialization data from the provided CSV file.
  
  1. Changes
    - Insert specialization data for various medical and healthcare fields
    - Ensure data is properly categorized
    - Add descriptions where appropriate
*/

-- Insert specializations from the provided CSV data
INSERT INTO specializations (name, category) VALUES
  ('Primary and Specialty Medical Care', 'Medical'),
  ('Nursing', 'Healthcare'),
  ('Pharmaceutical', 'Healthcare'),
  ('Laboratory Diagnostics', 'Diagnostics'),
  ('Radiology', 'Diagnostics'),
  ('Optometry', 'Specialty Care'),
  ('Rehabilitation Therapy', 'Therapy'),
  ('Basic Healthcare', 'Primary Care'),
  ('Dietetics', 'Nutrition'),
  ('Health Insurance', 'Insurance'),
  ('Medical and Health Products', 'Products'),
  ('Health Facilities', 'Facilities')
ON CONFLICT (name, category) DO NOTHING;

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

-- Insert specializations from the CSV with country and regulator information
INSERT INTO specializations (name, category, description) VALUES
  ('Medical and Dental Council of Nigeria', 'Regulatory', 'Primary and Specialty Medical Care regulator in Nigeria'),
  ('Nursing and Midwifery Council of Nigeria', 'Regulatory', 'Nursing regulator in Nigeria'),
  ('Pharmacists Council of Nigeria', 'Regulatory', 'Pharmaceutical regulator in Nigeria'),
  ('Medical Laboratory Science Council of Nigeria', 'Regulatory', 'Laboratory Diagnostics regulator in Nigeria'),
  ('Radiographers Registration Board of Nigeria', 'Regulatory', 'Radiology regulator in Nigeria'),
  ('Optometrists and Dispensing Opticians Registration Board of Nigeria', 'Regulatory', 'Optometry regulator in Nigeria'),
  ('Medical Rehabilitation Therapists (Registration) Board of Nigeria', 'Regulatory', 'Rehabilitation Therapy regulator in Nigeria'),
  ('Community Health Practitioners Registration Board of Nigeria', 'Regulatory', 'Basic Healthcare regulator in Nigeria'),
  ('Dietitians Council of Nigeria', 'Regulatory', 'Dietetics regulator in Nigeria'),
  ('National Health Insurance Authority', 'Regulatory', 'Health Insurance regulator in Nigeria'),
  ('National Agency for Food and Drug Administration and Control', 'Regulatory', 'Medical and Health Products regulator in Nigeria'),
  ('Department of Health Planning, Research and Statistics', 'Regulatory', 'Health Facilities regulator in Nigeria')
ON CONFLICT (name, category) DO NOTHING;

-- Update statistics
ANALYZE specializations;