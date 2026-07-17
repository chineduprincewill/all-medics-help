/*
  # Add Specialization and Country IDs to Licensing Authorities

  1. Changes
    - Ensure licensing_authorities has specialization_id and country_id columns
    - These columns were added in a previous migration, this ensures they exist

  2. Notes
    - This migration is idempotent and safe to run multiple times
*/

-- Ensure columns exist (they should already from previous migrations)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'licensing_authorities' AND column_name = 'specialization_id'
  ) THEN
    ALTER TABLE licensing_authorities ADD COLUMN specialization_id uuid REFERENCES specializations(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'licensing_authorities' AND column_name = 'country_id'
  ) THEN
    ALTER TABLE licensing_authorities ADD COLUMN country_id uuid REFERENCES countries(id);
  END IF;
END $$;