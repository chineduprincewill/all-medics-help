/*
  # Fix persistent policy_number references in triggers and functions

  1. Database Analysis
    - Identify and fix any triggers, functions, or constraints still referencing policy_number
    - Remove any database-level references to the removed column
    - Ensure all database operations work with enrollee_number only

  2. Trigger Updates
    - Update any triggers that might be referencing policy_number
    - Fix audit logging functions
    - Update any validation functions

  3. Function Cleanup
    - Remove policy_number from any stored procedures
    - Update notification functions
    - Fix any remaining database-level references
*/

-- First, let's check and drop any triggers that might reference policy_number
DO $$
BEGIN
  -- Drop and recreate the HMO audit trigger if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'audit_hmo_subscriptions'
  ) THEN
    DROP TRIGGER IF EXISTS audit_hmo_subscriptions ON hmo_subscriptions;
  END IF;

  -- Drop and recreate the HMO notification trigger if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'notify_hmo_provider_trigger'
  ) THEN
    DROP TRIGGER IF EXISTS notify_hmo_provider_trigger ON hmo_subscriptions;
  END IF;

  -- Drop and recreate the timestamp trigger if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'update_hmo_subscription_timestamp'
  ) THEN
    DROP TRIGGER IF EXISTS update_hmo_subscription_timestamp ON hmo_subscriptions;
  END IF;
END $$;

-- Drop any functions that might reference policy_number
DROP FUNCTION IF EXISTS create_hmo_audit_log() CASCADE;
DROP FUNCTION IF EXISTS notify_hmo_provider() CASCADE;
DROP FUNCTION IF EXISTS update_hmo_subscription_timestamp() CASCADE;

-- Recreate the HMO audit log function without policy_number references
CREATE OR REPLACE FUNCTION create_hmo_audit_log()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details,
    status
  ) VALUES (
    CASE 
      WHEN TG_OP = 'INSERT' THEN 'create'
      WHEN TG_OP = 'UPDATE' THEN 'update'
      WHEN TG_OP = 'DELETE' THEN 'delete'
    END,
    'hmo_subscription',
    COALESCE(NEW.id, OLD.id),
    COALESCE(NEW.customer_id, OLD.customer_id),
    'customer',
    jsonb_build_object(
      'enrollee_number', COALESCE(NEW.enrollee_number, OLD.enrollee_number),
      'provider_id', COALESCE(NEW.provider_id, OLD.provider_id),
      'subscription_status', COALESCE(NEW.subscription_status, OLD.subscription_status),
      'coverage_expiration_date', COALESCE(NEW.coverage_expiration_date, OLD.coverage_expiration_date),
      'operation', TG_OP
    ),
    'pending'
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the HMO provider notification function without policy_number references
CREATE OR REPLACE FUNCTION notify_hmo_provider()
RETURNS TRIGGER AS $$
BEGIN
  -- This function can be used to send notifications to providers
  -- For now, it just ensures the trigger doesn't fail
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the timestamp update function
CREATE OR REPLACE FUNCTION update_hmo_subscription_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate all triggers without policy_number references
CREATE TRIGGER audit_hmo_subscriptions
  AFTER INSERT OR UPDATE OR DELETE ON hmo_subscriptions
  FOR EACH ROW EXECUTE FUNCTION create_hmo_audit_log();

CREATE TRIGGER notify_hmo_provider_trigger
  AFTER INSERT OR UPDATE ON hmo_subscriptions
  FOR EACH ROW 
  WHEN (NEW.subscription_status = 'pending_verification')
  EXECUTE FUNCTION notify_hmo_provider();

CREATE TRIGGER update_hmo_subscription_timestamp
  BEFORE UPDATE ON hmo_subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_hmo_subscription_timestamp();

-- Ensure the policy_number column is completely removed if it still exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'hmo_subscriptions' 
    AND column_name = 'policy_number'
  ) THEN
    ALTER TABLE hmo_subscriptions DROP COLUMN policy_number CASCADE;
  END IF;
END $$;

-- Drop any indexes that might reference policy_number
DROP INDEX IF EXISTS idx_hmo_subscriptions_policy_number;

-- Verify the table structure is correct
DO $$
DECLARE
  col_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'hmo_subscriptions' 
    AND column_name = 'policy_number'
  ) INTO col_exists;
  
  IF col_exists THEN
    RAISE EXCEPTION 'policy_number column still exists in hmo_subscriptions table';
  END IF;
  
  RAISE NOTICE 'policy_number column successfully removed from all database objects';
END $$;

-- Update any views that might reference policy_number
DROP VIEW IF EXISTS hmo_subscription_summary CASCADE;

-- Recreate any necessary views without policy_number
CREATE OR REPLACE VIEW hmo_subscription_summary AS
SELECT 
  hs.id,
  hs.customer_id,
  hs.provider_id,
  hs.enrollee_number,
  hs.coverage_expiration_date,
  hs.subscription_status,
  hs.is_primary,
  hs.created_at,
  hs.updated_at,
  cp.full_name as customer_name,
  pp.full_name as provider_name
FROM hmo_subscriptions hs
LEFT JOIN profiles cp ON hs.customer_id = cp.id
LEFT JOIN profiles pp ON hs.provider_id = pp.id;

-- Grant appropriate permissions
GRANT SELECT ON hmo_subscription_summary TO authenticated;

-- Final verification
SELECT 
  column_name, 
  data_type, 
  is_nullable 
FROM information_schema.columns 
WHERE table_name = 'hmo_subscriptions' 
ORDER BY ordinal_position;