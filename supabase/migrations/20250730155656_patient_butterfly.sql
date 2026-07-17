/*
  # Fix timestamp comparison error in authenticate_admin function

  This migration fixes the data type mismatch error where we were comparing
  timestamp with time zone with time with time zone. The issue was in the
  account lockout logic where locked_until (timestamptz) was being compared
  with now() incorrectly.

  ## Changes Made
  1. Fixed locked_until comparison to use proper timestamptz comparison
  2. Ensured all timestamp operations use compatible data types
  3. Fixed session expiration logic to use proper timestamp arithmetic
*/

-- Drop and recreate the authenticate_admin function with fixed timestamp comparisons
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
  admin_record record;
  session_token_val text;
  current_time timestamptz := now();
BEGIN
  -- Get admin user record
  SELECT au.id, au.email, au.password_hash, au.role, au.permissions, au.is_active, 
         au.failed_login_attempts, au.locked_until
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

  -- Check if account is locked (fix: proper timestamptz comparison)
  IF admin_record.locked_until IS NOT NULL AND admin_record.locked_until > current_time THEN
    RAISE EXCEPTION 'Account is locked until %', admin_record.locked_until;
  END IF;

  -- Verify password (using crypt for bcrypt verification)
  IF NOT (admin_record.password_hash = crypt(password_input, admin_record.password_hash)) THEN
    -- Increment failed login attempts
    UPDATE admin_users 
    SET 
      failed_login_attempts = failed_login_attempts + 1,
      locked_until = CASE 
        WHEN failed_login_attempts + 1 >= 5 
        THEN current_time + INTERVAL '30 minutes'
        ELSE locked_until 
      END
    WHERE id = admin_record.id;
    
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Reset failed login attempts on successful login
  UPDATE admin_users 
  SET 
    failed_login_attempts = 0,
    locked_until = NULL,
    last_login = current_time
  WHERE id = admin_record.id;

  -- Generate session token
  session_token_val := encode(gen_random_bytes(32), 'hex');

  -- Clean up expired sessions for this admin
  DELETE FROM admin_sessions 
  WHERE admin_id = admin_record.id AND expires_at <= current_time;

  -- Create new session (fix: proper timestamptz arithmetic)
  INSERT INTO admin_sessions (admin_id, session_token, expires_at)
  VALUES (admin_record.id, session_token_val, current_time + INTERVAL '8 hours');

  -- Return admin data
  RETURN QUERY SELECT 
    admin_record.id,
    admin_record.role,
    admin_record.permissions,
    session_token_val;
END;
$$;