/*
  # Fix Regulator Auto-Verification Trigger

  1. Changes
    - Recreate the auto_verify_regulator_trigger that was missing
    - This trigger automatically verifies regulators when profile is 100% complete
    
  2. Notes
    - The trigger runs AFTER profile completion calculation
    - Only applies to regulator role
*/

-- Create function to auto-verify regulators at 100% completion
CREATE OR REPLACE FUNCTION auto_verify_regulator()
RETURNS TRIGGER AS $$
BEGIN
  -- Only apply to regulators
  IF NEW.role = 'regulator' THEN
    -- If profile is 100% complete and not already verified, verify it
    IF NEW.profile_completion_percentage >= 100 AND NEW.verification_status != 'verified' THEN
      NEW.verification_status := 'verified';
      NEW.verified_at := now();
      
      -- Log the auto-verification
      INSERT INTO audit_logs (
        action,
        entity_type,
        entity_id,
        user_id,
        user_role,
        details
      ) VALUES (
        'update',
        'profile_verification',
        NEW.id,
        NEW.id,
        'regulator',
        jsonb_build_object(
          'message', 'Auto-verified regulator profile at 100% completion',
          'completion_percentage', NEW.profile_completion_percentage,
          'verification_status', 'verified'
        )
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS auto_verify_regulator_trigger ON profiles;

-- Create the trigger (runs after profile completion calculation)
CREATE TRIGGER auto_verify_regulator_trigger
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION auto_verify_regulator();
