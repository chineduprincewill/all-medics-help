/*
  # Fix admin_id ambiguous column reference

  1. Database Functions
    - Drop and recreate authenticate_admin function with unambiguous variable names
    - Use distinct prefixes for all variables to avoid column conflicts
    - Ensure all column references are properly qualified

  2. Security
    - Maintain all existing security features
    - Keep password hashing and account locking logic
    - Preserve session management functionality
*/

-- Drop the existing function to recreate it without ambiguity
DROP FUNCTION IF EXISTS authenticate_admin(text, text);

-- Create the authenticate_admin function with unambiguous variable names
CREATE OR REPLACE FUNCTION authenticate_admin(
  p_email_input text,
  p_password_input text
)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  session_token text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin_record admin_users%ROWTYPE;
  v_current_time timestamptz := CURRENT_TIMESTAMP;
  v_session_token text;
  v_session_expires_at timestamptz;
BEGIN
  -- Get admin user record
  SELECT * INTO v_admin_record
  FROM admin_users au
  WHERE au.email = p_email_input;

  -- Check if user exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Check if account is active
  IF NOT v_admin_record.is_active THEN
    RAISE EXCEPTION 'Account is deactivated';
  END IF;

  -- Check if account is locked
  IF v_admin_record.locked_until IS NOT NULL AND v_admin_record.locked_until > v_current_time THEN
    RAISE EXCEPTION 'Account is locked until %', v_admin_record.locked_until;
  END IF;

  -- Verify password using crypt function
  IF NOT (v_admin_record.password_hash = crypt(p_password_input, v_admin_record.password_hash)) THEN
    -- Increment failed login attempts
    UPDATE admin_users 
    SET 
      failed_login_attempts = failed_login_attempts + 1,
      locked_until = CASE 
        WHEN failed_login_attempts + 1 >= 5 THEN v_current_time + INTERVAL '30 minutes'
        ELSE locked_until
      END,
      updated_at = v_current_time
    WHERE admin_users.id = v_admin_record.id;
    
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Reset failed login attempts on successful login
  UPDATE admin_users 
  SET 
    failed_login_attempts = 0,
    locked_until = NULL,
    last_login = v_current_time,
    updated_at = v_current_time
  WHERE admin_users.id = v_admin_record.id;

  -- Generate session token
  v_session_token := encode(gen_random_bytes(32), 'hex');
  v_session_expires_at := v_current_time + INTERVAL '8 hours';

  -- Clean up expired sessions for this admin
  DELETE FROM admin_sessions 
  WHERE admin_sessions.admin_id = v_admin_record.id 
    AND admin_sessions.expires_at <= v_current_time;

  -- Create new session
  INSERT INTO admin_sessions (admin_id, session_token, expires_at)
  VALUES (v_admin_record.id, v_session_token, v_session_expires_at);

  -- Return admin data
  RETURN QUERY SELECT 
    v_admin_record.id,
    v_admin_record.role,
    v_admin_record.permissions,
    v_session_token;
END;
$$;