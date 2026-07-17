/*
  # Add is_verified column to phone_numbers table

  1. Changes
    - Add `is_verified` column to phone_numbers table (boolean, default false)
    - This column is used by the profile completion percentage trigger
    
  2. Notes
    - Existing phone numbers will default to false (not verified)
    - The profile completion percentage calculation depends on at least one verified phone number
*/

-- Add is_verified column to phone_numbers table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'phone_numbers' AND column_name = 'is_verified'
  ) THEN
    ALTER TABLE phone_numbers ADD COLUMN is_verified boolean DEFAULT false;
  END IF;
END $$;
