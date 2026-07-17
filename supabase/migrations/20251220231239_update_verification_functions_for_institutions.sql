/*
  # Update Verification Functions to Support Healthcare Institutions
  
  1. Changes
    - Update admin_update_regulator_verification to handle both regulators and institutions
    - Rename function to admin_update_entity_verification for clarity
    - Update get_pending_regulator_verifications to include institutions
    - Rename function to get_pending_entity_verifications
    - Keep old functions as aliases for backward compatibility
    
  2. New Functionality
    - Admins can now verify/reject healthcare institutions (entity_type = 'institution')
    - Institutions appear in pending verification list alongside regulators
    - Maintains separate notification types for regulators and institutions
    
  3. Security
    - Only admins can approve/reject verification
    - Maintains existing RLS policies
*/

-- Create updated function that handles both regulators and healthcare institutions
CREATE OR REPLACE FUNCTION admin_update_entity_verification(
  p_entity_id uuid,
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
  v_entity_name text;
  v_entity_role text;
  v_entity_type text;
  v_notification_type text;
  v_result jsonb;
BEGIN
  -- Get admin info
  v_admin_id := auth.uid();
  
  SELECT role INTO v_admin_role
  FROM profiles
  WHERE id = v_admin_id;
  
  -- Check if user is admin
  IF v_admin_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can approve/reject entity verification';
  END IF;
  
  -- Validate verification status
  IF p_verification_status NOT IN ('verified', 'rejected') THEN
    RAISE EXCEPTION 'Invalid verification status. Must be "verified" or "rejected"';
  END IF;
  
  -- Get entity details
  SELECT first_name, role, entity_type
  INTO v_entity_name, v_entity_role, v_entity_type
  FROM profiles
  WHERE id = p_entity_id 
    AND (role = 'regulator' OR (role = 'healthcare' AND entity_type = 'institution'));
  
  IF v_entity_name IS NULL THEN
    RAISE EXCEPTION 'Entity not found or not eligible for verification';
  END IF;
  
  -- Determine notification type
  IF v_entity_role = 'regulator' THEN
    v_notification_type := 'regulator_verification';
  ELSE
    v_notification_type := 'institution_verification';
  END IF;
  
  -- Update entity verification status
  UPDATE profiles
  SET 
    verification_status = p_verification_status,
    verified_at = CASE WHEN p_verification_status = 'verified' THEN now() ELSE NULL END,
    updated_at = now()
  WHERE id = p_entity_id;
  
  -- Mark related notifications as read
  UPDATE admin_notifications
  SET 
    status = 'read',
    read_at = now(),
    read_by = v_admin_id
  WHERE entity_type IN ('regulator_verification', 'institution_verification')
    AND entity_id = p_entity_id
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
    v_notification_type,
    p_entity_id,
    v_admin_id,
    'admin',
    jsonb_build_object(
      'entity_id', p_entity_id,
      'entity_name', v_entity_name,
      'entity_role', v_entity_role,
      'entity_type', v_entity_type,
      'verification_status', p_verification_status,
      'admin_notes', p_admin_notes,
      'admin_id', v_admin_id,
      'timestamp', now()
    )
  );
  
  -- Build result
  v_result := jsonb_build_object(
    'success', true,
    'entity_id', p_entity_id,
    'entity_role', v_entity_role,
    'entity_type', v_entity_type,
    'verification_status', p_verification_status,
    'message', format('Entity "%s" has been %s', v_entity_name, p_verification_status)
  );
  
  RETURN v_result;
END;
$$;

-- Create backward-compatible alias for old function name
CREATE OR REPLACE FUNCTION admin_update_regulator_verification(
  p_regulator_id uuid,
  p_verification_status text,
  p_admin_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN admin_update_entity_verification(p_regulator_id, p_verification_status, p_admin_notes);
END;
$$;

-- Create updated function to get pending verifications (both regulators and institutions)
CREATE OR REPLACE FUNCTION get_pending_entity_verifications()
RETURNS TABLE (
  entity_id uuid,
  entity_role text,
  entity_type text,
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
    p.id as entity_id,
    p.role as entity_role,
    p.entity_type,
    p.first_name as organization_name,
    p.acronym,
    CASE 
      WHEN p.role = 'healthcare' THEN p.professional_email
      WHEN p.role = 'regulator' THEN p.official_email
      ELSE au.email
    END as email,
    p.profile_completion_percentage as completion_percentage,
    p.verification_status,
    p.created_at,
    p.updated_at,
    an.created_at as notification_created_at
  FROM profiles p
  JOIN auth.users au ON au.id = p.id
  LEFT JOIN admin_notifications an ON an.entity_id = p.id 
    AND an.entity_type IN ('regulator_verification', 'institution_verification')
    AND an.status = 'unread'
  WHERE (
    (p.role = 'regulator') OR 
    (p.role = 'healthcare' AND p.entity_type = 'institution')
  )
    AND p.profile_completion_percentage >= 100
    AND p.verification_status = 'pending'
  ORDER BY 
    CASE WHEN p.role = 'regulator' THEN 0 ELSE 1 END,
    an.created_at DESC NULLS LAST, 
    p.updated_at DESC;
END;
$$;

-- Create backward-compatible alias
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
BEGIN
  RETURN QUERY
  SELECT 
    entity_id as regulator_id,
    organization_name,
    acronym,
    email,
    completion_percentage,
    verification_status,
    created_at,
    updated_at,
    notification_created_at
  FROM get_pending_entity_verifications()
  WHERE entity_role = 'regulator';
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION admin_update_entity_verification(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_pending_entity_verifications() TO authenticated;

-- Update the notification function trigger to use correct entity type
CREATE OR REPLACE FUNCTION notify_admin_entity_complete()
RETURNS TRIGGER AS $$
DECLARE
  v_existing_notification uuid;
  v_notification_type text;
  v_entity_label text;
BEGIN
  -- Handle regulators
  IF NEW.role = 'regulator' 
     AND NEW.profile_completion_percentage >= 100 
     AND COALESCE(OLD.profile_completion_percentage, 0) < 100
     AND NEW.verification_status != 'verified' THEN
    
    v_notification_type := 'regulator_verification';
    v_entity_label := 'Regulator';
    
  -- Handle healthcare institutions
  ELSIF NEW.role = 'healthcare'
     AND NEW.entity_type = 'institution'
     AND NEW.profile_completion_percentage >= 100 
     AND COALESCE(OLD.profile_completion_percentage, 0) < 100
     AND NEW.verification_status != 'verified' THEN
    
    v_notification_type := 'institution_verification';
    v_entity_label := 'Healthcare Institution';
    
  ELSE
    RETURN NEW;
  END IF;
  
  -- Check if notification already exists
  SELECT id INTO v_existing_notification
  FROM admin_notifications
  WHERE entity_type = v_notification_type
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
      v_notification_type || '_ready',
      v_entity_label || ' Profile Ready for Review',
      format('%s "%s" has completed their profile (100%%) and is ready for verification review.', v_entity_label, NEW.first_name),
      v_notification_type,
      NEW.id,
      'high',
      'unread',
      jsonb_build_object(
        'entity_id', NEW.id,
        'entity_name', NEW.first_name,
        'entity_role', NEW.role,
        'entity_type', COALESCE(NEW.entity_type, ''),
        'completion_percentage', NEW.profile_completion_percentage,
        'current_status', NEW.verification_status,
        'profile_url', format('/admin/users/%s', NEW.id)
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comments for documentation
COMMENT ON FUNCTION admin_update_entity_verification IS 
  'Approve or reject verification for regulators and healthcare institutions. Only accessible by admin users.';
  
COMMENT ON FUNCTION get_pending_entity_verifications IS 
  'Get list of regulators and healthcare institutions pending verification at 100% profile completion.';
