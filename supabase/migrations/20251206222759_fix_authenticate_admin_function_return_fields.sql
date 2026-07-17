/*
  # Fix authenticate_admin function return fields

  1. Problem
    - Frontend expects: admin_id, admin_role, full_name, permissions, session_token
    - Function returns: id, role, email, permissions, session_token
    - Field name mismatch causing login failures
  
  2. Solution
    - Update function to return correctly named fields
    - Add full_name (derived from email or set as email)
*/

-- Drop the old function
DROP FUNCTION IF EXISTS authenticate_admin(text, text);

-- Recreate with correct return type
CREATE OR REPLACE FUNCTION authenticate_admin(
  email_input text,
  password_input text
)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  session_token text,
  full_name text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin_user RECORD;
  v_session_token text;
  v_password_valid boolean;
BEGIN
  -- Get admin user
  SELECT * INTO v_admin_user
  FROM admin_users
  WHERE email = email_input;

  -- Check if user exists
  IF v_admin_user IS NULL THEN
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Check if account is active
  IF NOT v_admin_user.is_active THEN
    RAISE EXCEPTION 'Account is deactivated';
  END IF;

  -- Check if account is locked
  IF v_admin_user.locked_until IS NOT NULL AND v_admin_user.locked_until > now() THEN
    RAISE EXCEPTION 'Account is locked until %', v_admin_user.locked_until;
  END IF;

  -- Verify password
  v_password_valid := v_admin_user.password_hash = crypt(password_input, v_admin_user.password_hash);

  IF NOT v_password_valid THEN
    -- Increment failed login attempts
    UPDATE admin_users
    SET 
      failed_login_attempts = failed_login_attempts + 1,
      locked_until = CASE 
        WHEN failed_login_attempts + 1 >= 5 THEN now() + interval '30 minutes'
        ELSE NULL
      END
    WHERE id = v_admin_user.id;

    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Reset failed login attempts on successful login
  UPDATE admin_users
  SET 
    failed_login_attempts = 0,
    locked_until = NULL,
    last_login = now()
  WHERE id = v_admin_user.id;

  -- Generate session token
  v_session_token := encode(gen_random_bytes(32), 'hex');

  -- Create session
  INSERT INTO admin_sessions (admin_id, session_token, expires_at)
  VALUES (
    v_admin_user.id,
    v_session_token,
    now() + interval '8 hours'
  );

  -- Return admin data with correct field names
  RETURN QUERY
  SELECT 
    v_admin_user.id AS admin_id,
    v_admin_user.role AS admin_role,
    v_admin_user.permissions,
    v_session_token AS session_token,
    split_part(v_admin_user.email, '@', 1) AS full_name;
END;
$$;
