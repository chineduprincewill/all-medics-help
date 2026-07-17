/*
  # Fix HMO Subscriptions Table - Remove policy_number field references

  1. Database Changes
    - Check if policy_number column exists and rename it to enrollee_number
    - Update any triggers, functions, or constraints that reference policy_number
    - Ensure the table structure matches the application expectations

  2. Security
    - Maintain existing RLS policies
    - Preserve all existing permissions and constraints

  3. Data Integrity
    - Safely migrate any existing data from policy_number to enrollee_number
    - Ensure no data loss during the migration
*/

-- First, check if policy_number column exists and rename it to enrollee_number
DO $$
BEGIN
  -- Check if policy_number column exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' 
    AND column_name = 'policy_number'
    AND table_schema = 'public'
  ) THEN
    -- Rename policy_number to enrollee_number
    ALTER TABLE hmo_subscriptions RENAME COLUMN policy_number TO enrollee_number;
    RAISE NOTICE 'Renamed policy_number column to enrollee_number';
  END IF;

  -- Ensure enrollee_number column exists with proper constraints
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' 
    AND column_name = 'enrollee_number'
    AND table_schema = 'public'
  ) THEN
    -- Add enrollee_number column if it doesn't exist
    ALTER TABLE hmo_subscriptions ADD COLUMN enrollee_number text NOT NULL DEFAULT '';
    RAISE NOTICE 'Added enrollee_number column';
  END IF;
END $$;

-- Update any functions or triggers that might reference policy_number
-- Check for trigger functions that might reference the old field name
DO $$
DECLARE
    func_record RECORD;
BEGIN
    -- Look for functions that might reference policy_number
    FOR func_record IN 
        SELECT proname, prosrc 
        FROM pg_proc 
        WHERE prosrc LIKE '%policy_number%'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    LOOP
        RAISE NOTICE 'Found function % that references policy_number. Manual review required.', func_record.proname;
    END LOOP;
END $$;

-- Ensure the table has the correct structure
ALTER TABLE hmo_subscriptions ALTER COLUMN enrollee_number SET NOT NULL;

-- Add index on enrollee_number for better performance
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_enrollee_number 
ON hmo_subscriptions(enrollee_number);

-- Verify the table structure
DO $$
BEGIN
    -- Check that enrollee_number exists and policy_number doesn't
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'hmo_subscriptions' 
        AND column_name = 'policy_number'
        AND table_schema = 'public'
    ) THEN
        RAISE EXCEPTION 'policy_number column still exists. Manual intervention required.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'hmo_subscriptions' 
        AND column_name = 'enrollee_number'
        AND table_schema = 'public'
    ) THEN
        RAISE EXCEPTION 'enrollee_number column does not exist. Manual intervention required.';
    END IF;

    RAISE NOTICE 'HMO subscriptions table structure verified successfully';
END $$;