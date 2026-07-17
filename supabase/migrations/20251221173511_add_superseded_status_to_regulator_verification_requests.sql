/*
  # Add 'superseded' Status to Regulator Verification Requests

  1. Changes
    - Add 'superseded' as a valid status for regulator_verification_requests
    - This status is used when license information is updated and a new verification request is created

  2. Notes
    - Superseded requests are no longer active but kept for audit trail
*/

-- Drop existing constraint and recreate with new status
ALTER TABLE regulator_verification_requests 
DROP CONSTRAINT IF EXISTS regulator_verification_requests_status_check;

ALTER TABLE regulator_verification_requests
ADD CONSTRAINT regulator_verification_requests_status_check
CHECK (status IN ('pending', 'approved', 'rejected', 'under_review', 'superseded'));