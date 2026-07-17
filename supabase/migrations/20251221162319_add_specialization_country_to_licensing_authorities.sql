/*
  # Add Specialization and Country IDs to Licensing Authorities
  
  1. Changes
    - Add `specialization_id` column to licensing_authorities for filtering
    - Add `country_id` column to licensing_authorities for filtering
    - These will be populated from regulator profiles when they are verified
    
  2. Purpose
    - Healthcare providers should only see licensing authorities that match their specialization and country
    - This enables proper filtering in the account settings dropdown
*/

-- Add specialization_id to link to specializations table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'licensing_authorities' AND column_name = 'specialization_id'
  ) THEN
    ALTER TABLE licensing_authorities 
    ADD COLUMN specialization_id uuid REFERENCES specializations(id);
  END IF;
END $$;

-- Add country_id to link to countries table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'licensing_authorities' AND column_name = 'country_id'
  ) THEN
    ALTER TABLE licensing_authorities 
    ADD COLUMN country_id uuid REFERENCES countries(id);
  END IF;
END $$;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_licensing_authorities_specialization_id 
  ON licensing_authorities(specialization_id);

CREATE INDEX IF NOT EXISTS idx_licensing_authorities_country_id 
  ON licensing_authorities(country_id);

-- Add comment for documentation
COMMENT ON COLUMN licensing_authorities.specialization_id IS 
  'Specialization that this licensing authority regulates. Used for filtering authorities by healthcare provider specialization.';

COMMENT ON COLUMN licensing_authorities.country_id IS 
  'Country where this licensing authority operates. Used for filtering authorities by healthcare provider country.';
