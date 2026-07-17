/*
  # Change policy_number to enrollee_number in HMO subscriptions

  1. Schema Changes
    - Rename policy_number column to enrollee_number in hmo_subscriptions table
    - Update any references or constraints

  2. Data Migration
    - Preserve existing data during column rename
*/

-- Rename the column from policy_number to enrollee_number
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'policy_number'
  ) THEN
    ALTER TABLE hmo_subscriptions RENAME COLUMN policy_number TO enrollee_number;
  END IF;
END $$;