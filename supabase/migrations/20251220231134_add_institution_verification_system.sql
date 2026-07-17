/*
  # Add Institution Verification System
  
  1. Changes
    - Healthcare providers with entity_type = 'institution' now require admin review
    - Similar to regulators, institutions need manual verification at 100% completion
    - Admin notifications sent when institution profile reaches 100%
    
  2. Verification Requirements
    - Institutions must reach 100% profile completion
    - Admin reviews and manually verifies the institution
    - No auto-verification for institutions
    
  3. Notes
    - Individual healthcare providers can still be verified through existing process
    - Only affects entity_type = 'institution'
    - Maintains consistency with regulator verification flow
    
  4. Security
    - Maintains existing RLS policies
    - Only adds notification logic
*/

-- Update the notification function to include institutions
CREATE OR REPLACE FUNCTION notify_admin_entity_complete()
RETURNS TRIGGER AS $$
BEGIN
  -- Notify when regulator reaches 100% completion
  IF NEW.role = 'regulator' 
     AND NEW.profile_completion_percentage >= 100 
     AND COALESCE(OLD.profile_completion_percentage, 0) < 100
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
    
  -- Notify when healthcare institution reaches 100% completion
  ELSIF NEW.role = 'healthcare'
     AND NEW.entity_type = 'institution'
     AND NEW.profile_completion_percentage >= 100 
     AND COALESCE(OLD.profile_completion_percentage, 0) < 100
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
      'Healthcare Institution Ready for Review',
      'A healthcare institution (' || COALESCE(NEW.first_name, 'Unknown') || ') has completed their profile and is ready for verification.',
      'info',
      'profile',
      NEW.id
    FROM admin_users
    WHERE admin_users.role IN ('super_admin', 'admin');
    
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop old trigger if exists
DROP TRIGGER IF EXISTS notify_admin_regulator_complete_trigger ON profiles;
DROP TRIGGER IF EXISTS notify_admin_entity_complete_trigger ON profiles;

-- Create new trigger for both regulators and institutions
CREATE TRIGGER notify_admin_entity_complete_trigger
  AFTER INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION notify_admin_entity_complete();

-- Add constraint to validate entity_type values
DO $$
BEGIN
  -- Drop constraint if it exists
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'entity_type_check' 
    AND conrelid = 'profiles'::regclass
  ) THEN
    ALTER TABLE profiles DROP CONSTRAINT entity_type_check;
  END IF;
  
  -- Add constraint
  ALTER TABLE profiles ADD CONSTRAINT entity_type_check 
    CHECK (entity_type IS NULL OR entity_type IN ('individual', 'institution'));
END $$;

-- Add comment to document the verification requirement
COMMENT ON COLUMN profiles.entity_type IS 
  'Type of healthcare entity: individual or institution. Institutions require admin verification similar to regulators.';

-- Create index for faster queries on entity_type
CREATE INDEX IF NOT EXISTS idx_profiles_entity_type ON profiles(entity_type) 
  WHERE entity_type = 'institution';

-- Create index for verification status queries
CREATE INDEX IF NOT EXISTS idx_profiles_verification_pending ON profiles(role, verification_status, profile_completion_percentage)
  WHERE verification_status = 'pending';
