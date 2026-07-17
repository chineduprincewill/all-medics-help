/*
  # Fix last_name check constraint to allow NULL values

  1. Changes
    - Drop the existing last_name_check constraint
    - Add new constraint that allows NULL values but validates non-NULL values
    
  2. Security
    - Maintains data validation for non-NULL last names
    - Allows NULL values since the column is nullable
*/

-- Drop the existing constraint that doesn't allow NULL
ALTER TABLE profiles 
DROP CONSTRAINT IF EXISTS last_name_check;

-- Add new constraint that allows NULL but validates non-NULL values
ALTER TABLE profiles 
ADD CONSTRAINT last_name_check 
CHECK (last_name IS NULL OR last_name ~ '^[A-Za-z\-\s]+$');