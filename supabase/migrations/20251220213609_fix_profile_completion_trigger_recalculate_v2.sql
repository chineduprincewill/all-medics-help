/*
  # Fix Profile Completion Trigger and Recalculate Existing Profiles
  
  1. Changes
    - Drop and recreate the profile completion trigger properly
    - Recalculate all existing profiles to reflect the new geocoordinate requirement
    
  2. Important
    - This ensures the updated function is properly triggered
    - All existing profiles will be updated with correct completion percentages
    
  3. Security
    - Maintains existing RLS policies
*/

-- Drop existing trigger
DROP TRIGGER IF EXISTS update_profile_completion_percentage ON profiles;

-- Recreate profile completion trigger
CREATE TRIGGER update_profile_completion_percentage
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION calculate_profile_completion_percentage();

-- Force recalculation of all existing profiles by touching the updated_at field
-- This will trigger the profile completion calculation
UPDATE profiles
SET updated_at = updated_at
WHERE role IN ('customer', 'healthcare', 'regulator');