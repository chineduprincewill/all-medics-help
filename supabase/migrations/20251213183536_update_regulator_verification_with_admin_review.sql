/*
  # Update Regulator Verification to Require Admin Review

  1. Changes
    - Remove automatic verification for regulators at 100% completion
    - Create notification system for admins when regulator reaches 100% completion
    - Admins must manually review and approve regulator verification
    
  2. New Tables
    - admin_notifications - Stores notifications for admin review
    
  3. Process
    - When regulator reaches 100% completion, create admin notification
    - Admin reviews the regulator profile
    - Admin manually approves/rejects verification
    
  4. Security
    - Only admins can approve/reject verification
    - RLS policies ensure proper access control
*/

-- Create admin notifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  entity_type text,
  entity_id uuid,
  priority text DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status text DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'archived')),
  created_at timestamptz DEFAULT now(),
  read_at timestamptz,
  read_by uuid REFERENCES profiles(id),
  metadata jsonb DEFAULT '{}'::jsonb
);

-- Create indexes for admin notifications
CREATE INDEX IF NOT EXISTS idx_admin_notifications_status ON admin_notifications(status);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_type ON admin_notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_created_at ON admin_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_entity ON admin_notifications(entity_type, entity_id);

-- Enable RLS on admin notifications
ALTER TABLE admin_notifications ENABLE ROW LEVEL SECURITY;

-- Admin notifications policies
DROP POLICY IF EXISTS "Admins can view all notifications" ON admin_notifications;
CREATE POLICY "Admins can view all notifications"
  ON admin_notifications
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can update notifications" ON admin_notifications;
CREATE POLICY "Admins can update notifications"
  ON admin_notifications
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Drop the auto-verification trigger
DROP TRIGGER IF EXISTS auto_verify_regulator_trigger ON profiles;
DROP FUNCTION IF EXISTS auto_verify_regulator() CASCADE;

-- Create function to notify admins when regulator reaches 100% completion
CREATE OR REPLACE FUNCTION notify_admin_regulator_complete()
RETURNS TRIGGER AS $$
DECLARE
  v_existing_notification uuid;
BEGIN
  -- Only apply to regulators
  IF NEW.role = 'regulator' THEN
    -- Check if profile just reached 100% completion
    IF NEW.profile_completion_percentage >= 100 
       AND (OLD.profile_completion_percentage IS NULL OR OLD.profile_completion_percentage < 100)
       AND NEW.verification_status != 'verified' THEN
      
      -- Check if notification already exists
      SELECT id INTO v_existing_notification
      FROM admin_notifications
      WHERE entity_type = 'regulator_verification'
        AND entity_id = NEW.id
        AND status = 'unread';
      
      -- Create notification only if one doesn't exist
      IF v_existing_notification IS NULL THEN
        INSERT INTO admin_notifications (
          notification_type,
          title,
          message,
          entity_type,
          entity_id,
          priority,
          status,
          metadata
        ) VALUES (
          'regulator_verification_ready',
          'Regulator Profile Ready for Review',
          format('Regulator "%s" has completed their profile (100%%) and is ready for verification review.', NEW.first_name),
          'regulator_verification',
          NEW.id,
          'high',
          'unread',
          jsonb_build_object(
            'regulator_id', NEW.id,
            'regulator_name', NEW.first_name,
            'completion_percentage', NEW.profile_completion_percentage,
            'current_status', NEW.verification_status,
            'profile_url', format('/admin/users/%s', NEW.id)
          )
        );
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to notify admins
DROP TRIGGER IF EXISTS notify_admin_regulator_complete_trigger ON profiles;
CREATE TRIGGER notify_admin_regulator_complete_trigger
  AFTER INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION notify_admin_regulator_complete();

-- Create function for admins to approve/reject regulator verification
CREATE OR REPLACE FUNCTION admin_update_regulator_verification(
  p_regulator_id uuid,
  p_verification_status text,
  p_admin_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin_id uuid;
  v_admin_role text;
  v_regulator_name text;
  v_result jsonb;
BEGIN
  -- Get admin info
  v_admin_id := auth.uid();
  
  SELECT role INTO v_admin_role
  FROM profiles
  WHERE id = v_admin_id;
  
  -- Check if user is admin
  IF v_admin_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can approve/reject regulator verification';
  END IF;
  
  -- Validate verification status
  IF p_verification_status NOT IN ('verified', 'rejected') THEN
    RAISE EXCEPTION 'Invalid verification status. Must be "verified" or "rejected"';
  END IF;
  
  -- Get regulator name
  SELECT first_name INTO v_regulator_name
  FROM profiles
  WHERE id = p_regulator_id AND role = 'regulator';
  
  IF v_regulator_name IS NULL THEN
    RAISE EXCEPTION 'Regulator not found';
  END IF;
  
  -- Update regulator verification status
  UPDATE profiles
  SET 
    verification_status = p_verification_status,
    updated_at = now()
  WHERE id = p_regulator_id;
  
  -- Mark related notifications as read
  UPDATE admin_notifications
  SET 
    status = 'read',
    read_at = now(),
    read_by = v_admin_id
  WHERE entity_type = 'regulator_verification'
    AND entity_id = p_regulator_id
    AND status = 'unread';
  
  -- Create audit log
  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details
  ) VALUES (
    'update',
    'regulator_verification',
    p_regulator_id,
    v_admin_id,
    'admin',
    jsonb_build_object(
      'regulator_id', p_regulator_id,
      'regulator_name', v_regulator_name,
      'verification_status', p_verification_status,
      'admin_notes', p_admin_notes,
      'admin_id', v_admin_id,
      'timestamp', now()
    )
  );
  
  -- Build result
  v_result := jsonb_build_object(
    'success', true,
    'regulator_id', p_regulator_id,
    'verification_status', p_verification_status,
    'message', format('Regulator "%s" has been %s', v_regulator_name, p_verification_status)
  );
  
  RETURN v_result;
END;
$$;

-- Grant execute permission to authenticated users (function checks for admin role internally)
GRANT EXECUTE ON FUNCTION admin_update_regulator_verification(uuid, text, text) TO authenticated;

-- Create function to get pending regulator verifications
CREATE OR REPLACE FUNCTION get_pending_regulator_verifications()
RETURNS TABLE (
  regulator_id uuid,
  organization_name text,
  acronym text,
  email text,
  completion_percentage integer,
  verification_status text,
  created_at timestamptz,
  updated_at timestamptz,
  notification_created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin_role text;
BEGIN
  -- Check if user is admin
  SELECT role INTO v_admin_role
  FROM profiles
  WHERE id = auth.uid();
  
  IF v_admin_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can view pending verifications';
  END IF;
  
  RETURN QUERY
  SELECT 
    p.id as regulator_id,
    p.first_name as organization_name,
    p.acronym,
    au.email,
    p.profile_completion_percentage as completion_percentage,
    p.verification_status,
    p.created_at,
    p.updated_at,
    an.created_at as notification_created_at
  FROM profiles p
  JOIN auth.users au ON au.id = p.id
  LEFT JOIN admin_notifications an ON an.entity_id = p.id 
    AND an.entity_type = 'regulator_verification' 
    AND an.status = 'unread'
  WHERE p.role = 'regulator'
    AND p.profile_completion_percentage >= 100
    AND p.verification_status = 'pending'
  ORDER BY an.created_at DESC NULLS LAST, p.updated_at DESC;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_pending_regulator_verifications() TO authenticated;