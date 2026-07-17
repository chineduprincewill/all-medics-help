/*
  # Update HMO subscriptions column names

  1. Column Changes
    - Rename `policy_number` to `enrollee_number`
    - Rename `expiration_date` to `coverage_expiration_date`
  
  2. Index Updates
    - Update any indexes that reference the renamed columns
  
  3. Constraint Updates
    - Update any constraints that reference the renamed columns
*/

-- Rename policy_number to enrollee_number
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'policy_number'
  ) THEN
    ALTER TABLE hmo_subscriptions RENAME COLUMN policy_number TO enrollee_number;
  END IF;
END $$;

-- Rename expiration_date to coverage_expiration_date
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'expiration_date'
  ) THEN
    ALTER TABLE hmo_subscriptions RENAME COLUMN expiration_date TO coverage_expiration_date;
  END IF;
END $$;

-- Update the expiration check constraint to use the new column name
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'hmo_subscriptions' AND constraint_name = 'hmo_subscriptions_expiration_check'
  ) THEN
    ALTER TABLE hmo_subscriptions DROP CONSTRAINT hmo_subscriptions_expiration_check;
    ALTER TABLE hmo_subscriptions ADD CONSTRAINT hmo_subscriptions_coverage_expiration_check 
      CHECK (coverage_expiration_date > CURRENT_DATE);
  END IF;
END $$;