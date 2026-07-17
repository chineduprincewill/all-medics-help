/*
  # Add policy_number column to hmo_subscriptions table

  1. Changes
    - Add `policy_number` column to `hmo_subscriptions` table
    - Set as NOT NULL with text type
    - Add index for performance

  This migration adds the missing policy_number column that the frontend expects.
*/

-- Add policy_number column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'policy_number'
  ) THEN
    ALTER TABLE hmo_subscriptions ADD COLUMN policy_number text NOT NULL DEFAULT '';
  END IF;
END $$;

-- Add index on policy_number for better query performance
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_policy_number 
ON hmo_subscriptions (policy_number);

-- Remove the default value after adding the column
ALTER TABLE hmo_subscriptions ALTER COLUMN policy_number DROP DEFAULT;