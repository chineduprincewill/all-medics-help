/*
  # Remove all policy_number references from hmo_subscriptions table

  1. Database Changes
    - Drop policy_number column from hmo_subscriptions table
    - Drop any indexes on policy_number column
    - Update any constraints that reference policy_number

  2. Security
    - Maintain existing RLS policies
    - No changes to existing permissions

  3. Notes
    - This migration removes all traces of policy_number from the database
    - Only enrollee_number will remain as the identifier
*/

-- Drop index on policy_number if it exists
DROP INDEX IF EXISTS idx_hmo_subscriptions_policy_number;

-- Drop the policy_number column if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'policy_number'
  ) THEN
    ALTER TABLE hmo_subscriptions DROP COLUMN policy_number;
  END IF;
END $$;

-- Verify the column is removed
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'policy_number'
  ) THEN
    RAISE EXCEPTION 'Failed to remove policy_number column';
  END IF;
END $$;