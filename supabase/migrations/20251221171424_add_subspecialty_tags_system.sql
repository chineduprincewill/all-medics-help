/*
  # Add Sub-Specialty Tags System for Healthcare Providers

  1. Changes
    - Convert profiles.sub_specialty from text to text[] array to support multiple sub-specialties
    - This allows healthcare providers to tag multiple sub-specialties similar to product tags
    
  2. Notes
    - Existing sub_specialty values will be preserved and converted to single-element arrays
    - Empty/null values will remain as null
*/

-- Safely convert sub_specialty from text to text[] array
DO $$
BEGIN
  -- First, create a temporary column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'sub_specialty_tags'
  ) THEN
    ALTER TABLE profiles ADD COLUMN sub_specialty_tags text[];
  END IF;

  -- Copy existing data, converting non-null text values to arrays
  UPDATE profiles 
  SET sub_specialty_tags = ARRAY[sub_specialty]
  WHERE sub_specialty IS NOT NULL AND sub_specialty != '';

  -- Drop the old column
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'sub_specialty'
  ) THEN
    ALTER TABLE profiles DROP COLUMN sub_specialty;
  END IF;

  -- Rename the new column to sub_specialty
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'sub_specialty_tags'
  ) THEN
    ALTER TABLE profiles RENAME COLUMN sub_specialty_tags TO sub_specialty;
  END IF;
END $$;