/*
  # Update HMO subscription status terminology

  1. Changes
    - Update status constraint to use 'disclaimed' instead of 'rejected'
    - Update any existing 'rejected' records to 'disclaimed'

  2. Security
    - No changes to RLS policies needed
*/

-- Update existing records that have 'rejected' status to 'disclaimed'
UPDATE hmo_subscriptions 
SET subscription_status = 'disclaimed' 
WHERE subscription_status = 'rejected';

-- Drop the old constraint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'hmo_subscriptions_status_check' 
    AND table_name = 'hmo_subscriptions'
  ) THEN
    ALTER TABLE hmo_subscriptions DROP CONSTRAINT hmo_subscriptions_status_check;
  END IF;
END $$;

-- Add the new constraint with updated terminology
ALTER TABLE hmo_subscriptions 
ADD CONSTRAINT hmo_subscriptions_status_check 
CHECK (subscription_status = ANY (ARRAY['pending_verification'::text, 'verified'::text, 'disclaimed'::text, 'expired'::text]));