/*
  # Relax Healthcare Provider Requirements

  1. Changes
    - Drop healthcare_provider_requirements constraint
    - Allow healthcare providers to register without specialization/license initially
    - Keep role validation intact
*/

-- Drop the healthcare provider requirements constraint
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS healthcare_provider_requirements;

-- Keep role validation check
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE profiles
ADD CONSTRAINT profiles_role_check 
CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin'));