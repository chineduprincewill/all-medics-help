/*
  # Fix ambiguous column reference in admin authentication

  1. Updates
    - Fix ambiguous column reference "admin_id" in authenticate_admin function
    - Properly qualify all column references with table aliases
    - Ensure function parameters don't conflict with column names

  2. Security
    - Maintains all existing security features
    - Preserves password hashing and session management
*/

-- Drop and recreate the authenticate_admin function with proper column qualification
DROP FUNCTION IF EXISTS authenticate_admin(text, text);

CREATE OR REPLACE FUNCTION authenticate_admin(
  email_input text,
  password_input text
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
  admin_record admin_users%ROWTYPE;
  new_session_token text;
  current_time timestamptz := now();
BEGIN
  -- Check if account is locked
  SELECT * INTO admin_record
  FROM admin_users au
  WHERE au.email = email_input;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid credentials';
  END IF;
  
  -- Check if account is locked
  IF admin_record.locked_until IS NOT NULL AND admin_record.locked_until > current_time THEN
    RAISE EXCEPTION 'Account is locked until %', admin_record.locked_until;
  END IF;
  
  -- Check if account is active
  IF NOT admin_record.is_active THEN
    RAISE EXCEPTION 'Account is deactivated';
  END IF;
  
  -- Verify password
  IF NOT crypt(password_input, admin_record.password_hash) = admin_record.password_hash THEN
    -- Increment failed attempts
    UPDATE admin_users 
    SET 
      failed_login_attempts = COALESCE(failed_login_attempts, 0) + 1,
      locked_until = CASE 
        WHEN COALESCE(failed_login_attempts, 0) + 1 >= 5 
        THEN current_time + interval '30 minutes'
        ELSE NULL
      END
    WHERE admin_users.id = admin_record.id;
    
    RAISE EXCEPTION 'Invalid credentials';
  END IF;
  
  -- Reset failed attempts on successful login
  UPDATE admin_users 
  SET 
    failed_login_attempts = 0,
    locked_until = NULL,
    last_login = current_time
  WHERE admin_users.id = admin_record.id;
  
  -- Generate session token
  new_session_token := encode(gen_random_bytes(32), 'hex');
  
  -- Clean up old sessions
  DELETE FROM admin_sessions 
  WHERE admin_sessions.admin_id = admin_record.id 
    OR expires_at < current_time;
  
  -- Create new session
  INSERT INTO admin_sessions (admin_id, session_token, expires_at)
  VALUES (admin_record.id, new_session_token, current_time + interval '8 hours');
  
  -- Return admin data
  RETURN QUERY SELECT 
    admin_record.id as admin_id,
    admin_record.role as admin_role,
    admin_record.permissions,
    new_session_token as session_token;
END;
$$;

-- Also fix the validate_admin_session function
DROP FUNCTION IF EXISTS validate_admin_session(text);

CREATE OR REPLACE FUNCTION validate_admin_session(token_input text)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  email text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    au.id as admin_id,
    au.role as admin_role,
    au.permissions,
    au.email
  FROM admin_sessions asess
  JOIN admin_users au ON au.id = asess.admin_id
  WHERE asess.session_token = token_input
    AND asess.expires_at > now()
    AND au.is_active = true;
END;
$$;