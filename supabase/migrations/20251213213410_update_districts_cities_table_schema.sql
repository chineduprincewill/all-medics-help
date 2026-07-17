/*
  # Update Districts and Cities Table Schema

  1. Changes to Districts Table
    - Drop city_id column
    - Add state_id column with foreign key reference to states table
    - Maintain RLS policies
  
  2. Changes to Cities Table
    - Drop region_id column
    - Add state_id column with foreign key reference to states table
    - Maintain RLS policies

  ## Notes
  - Using IF EXISTS to prevent errors when dropping columns
  - Using IF NOT EXISTS for adding new columns safely
*/

-- Update Districts Table
DO $$
BEGIN
  -- Drop foreign key constraint on city_id if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'districts_city_id_fkey' 
    AND table_name = 'districts'
  ) THEN
    ALTER TABLE districts DROP CONSTRAINT districts_city_id_fkey;
  END IF;

  -- Drop city_id column if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'districts' AND column_name = 'city_id'
  ) THEN
    ALTER TABLE districts DROP COLUMN city_id;
  END IF;

  -- Add state_id column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'districts' AND column_name = 'state_id'
  ) THEN
    ALTER TABLE districts ADD COLUMN state_id uuid NOT NULL REFERENCES states(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Update Cities Table
DO $$
BEGIN
  -- Drop foreign key constraint on region_id if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'cities_region_id_fkey' 
    AND table_name = 'cities'
  ) THEN
    ALTER TABLE cities DROP CONSTRAINT cities_region_id_fkey;
  END IF;

  -- Drop region_id column if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'cities' AND column_name = 'region_id'
  ) THEN
    ALTER TABLE cities DROP COLUMN region_id;
  END IF;

  -- Add state_id column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'cities' AND column_name = 'state_id'
  ) THEN
    ALTER TABLE cities ADD COLUMN state_id uuid NOT NULL REFERENCES states(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_districts_state_id ON districts(state_id);
CREATE INDEX IF NOT EXISTS idx_cities_state_id ON cities(state_id);