/*
  # Fix timestamp comparison errors in authenticate_admin function

  1. Completely rewrite authenticate_admin function
  2. Use proper timestamp types throughout
  3. Eliminate all type comparison issues
  4. Use CURRENT_TIMESTAMP consistently
*/

-- Drop the existing function first
DROP FUNCTION IF EXISTS authenticate_admin(text, text);

-- Create the corrected authenticate_admin function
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
  admin_record RECORD;
  new_session_token text;
  current_timestamp_val timestamptz;
BEGIN
  -- Get current timestamp once
  current_timestamp_val := CURRENT_TIMESTAMP;
  
  -- Find admin user by email
  SELECT au.id, au.email, au.password_hash, au.role, au.permissions, 
         au.is_active, au.failed_login_attempts, au.locked_until
  INTO admin_record
  FROM admin_users au
  WHERE au.email = email_input;

  -- Check if user exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Check if account is active
  IF NOT admin_record.is_active THEN
    RAISE EXCEPTION 'Account is deactivated';
  END IF;

  -- Check if account is locked (only if locked_until is not null)
  IF admin_record.locked_until IS NOT NULL AND admin_record.locked_until > current_timestamp_val THEN
    RAISE EXCEPTION 'Account is locked until %', admin_record.locked_until;
  END IF;

  -- Verify password using crypt
  IF NOT (admin_record.password_hash = crypt(password_input, admin_record.password_hash)) THEN
    -- Increment failed login attempts
    UPDATE admin_users 
    SET failed_login_attempts = failed_login_attempts + 1,
        locked_until = CASE 
          WHEN failed_login_attempts + 1 >= 5 
          THEN current_timestamp_val + INTERVAL '30 minutes'
          ELSE locked_until
        END
    WHERE id = admin_record.id;
    
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Reset failed login attempts on successful login
  UPDATE admin_users 
  SET failed_login_attempts = 0,
      locked_until = NULL,
      last_login = current_timestamp_val
  WHERE id = admin_record.id;

  -- Generate session token
  new_session_token := encode(gen_random_bytes(32), 'hex');

  -- Clean up expired sessions for this admin
  DELETE FROM admin_sessions 
  WHERE admin_id = admin_record.id 
    AND expires_at < current_timestamp_val;

  -- Create new session
  INSERT INTO admin_sessions (admin_id, session_token, expires_at)
  VALUES (
    admin_record.id, 
    new_session_token, 
    current_timestamp_val + INTERVAL '8 hours'
  );

  -- Return admin data
  RETURN QUERY SELECT 
    admin_record.id,
    admin_record.role,
    admin_record.permissions,
    new_session_token;
END;
$$;