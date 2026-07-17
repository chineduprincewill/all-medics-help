/*
  # Remove Regulator Auto-Verification

  1. Changes
    - Remove auto-verification for regulators at 100% completion
    - Regulators now require admin review and manual verification
    - Keep admin notification system for when regulators reach 100%
    
  2. Notes
    - Admin notification trigger already exists (notify_admin_regulator_complete_trigger)
    - This migration only removes the auto-verification behavior
*/

-- Remove the auto-verification trigger
DROP TRIGGER IF EXISTS auto_verify_regulator_trigger ON profiles;

-- Remove the auto-verification function
DROP FUNCTION IF EXISTS auto_verify_regulator();

-- Ensure the admin notification trigger exists
-- This notifies admins when a regulator reaches 100% completion for manual review
DO $$
BEGIN
  -- Check if the notify function exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc WHERE proname = 'notify_admin_regulator_complete'
  ) THEN
    -- Create notification function if it doesn't exist
    CREATE OR REPLACE FUNCTION notify_admin_regulator_complete()
    RETURNS TRIGGER AS $func$
    BEGIN
      -- Only notify when regulator reaches 100% completion and is not verified
      IF NEW.role = 'regulator' 
         AND NEW.profile_completion_percentage >= 100 
         AND OLD.profile_completion_percentage < 100
         AND NEW.verification_status != 'verified' THEN
        
        -- Insert notification for admins to review
        INSERT INTO notifications (
          user_id,
          title,
          message,
          type,
          related_entity_type,
          related_entity_id
        )
        SELECT 
          admin_users.user_id,
          'Regulator Profile Ready for Review',
          'A new regulator (' || COALESCE(NEW.first_name, 'Unknown') || ') has completed their profile and is ready for verification.',
          'info',
          'profile',
          NEW.id
        FROM admin_users
        WHERE admin_users.role IN ('super_admin', 'admin');
        
      END IF;
      
      RETURN NEW;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;
  END IF;
  
  -- Ensure the trigger exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'notify_admin_regulator_complete_trigger'
  ) THEN
    CREATE TRIGGER notify_admin_regulator_complete_trigger
      AFTER INSERT OR UPDATE ON profiles
      FOR EACH ROW
      EXECUTE FUNCTION notify_admin_regulator_complete();
  END IF;
END $$;
