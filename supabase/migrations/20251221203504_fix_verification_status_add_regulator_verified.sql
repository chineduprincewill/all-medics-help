/*
  # Fix Verification Status Constraint to Include Regulator Verified

  1. Changes
    - Update `verification_status_check` constraint on `profiles` table
    - Add 'regulator_verified' as a valid verification status value
    
  2. Security
    - No security changes, only constraint update
    
  3. Notes
    - This allows healthcare providers to have an intermediate status when verified by regulators
    - Full verification flow: pending -> regulator_verified -> verified
    - Resolves constraint violation error when regulators approve healthcare providers
*/

-- Update the verification status constraint to include 'regulator_verified'
DO $$ 
BEGIN
  -- Drop the existing constraint
  ALTER TABLE profiles 
    DROP CONSTRAINT IF EXISTS verification_status_check;
  
  -- Add the updated constraint with 'regulator_verified' included
  ALTER TABLE profiles
    ADD CONSTRAINT verification_status_check
    CHECK (verification_status IN ('pending', 'verified', 'rejected', 'regulator_verified'));
END $$;