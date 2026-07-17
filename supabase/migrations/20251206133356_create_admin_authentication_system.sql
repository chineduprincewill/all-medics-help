/*
  # Create Admin Authentication System

  1. Functions
    - `authenticate_admin()` - Authenticates admin users and creates sessions
    - Helper functions for password hashing using pgcrypto

  2. Initial Data
    - Create super_admin account with default credentials
    
  3. Security
    - Password hashing using bcrypt
    - Session token generation
    - Failed login attempt tracking
    - Account locking after multiple failed attempts
*/

-- Enable pgcrypto extension for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Function to authenticate admin and create session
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

  -- Return admin data
  RETURN QUERY
  SELECT 
    v_admin_user.id,
    v_admin_user.role,
    v_admin_user.permissions,
    v_session_token,
    v_admin_user.email;
END;
$$;

-- Function to verify admin session
CREATE OR REPLACE FUNCTION verify_admin_session(token_input text)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[]
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    au.id,
    au.role,
    au.permissions
  FROM admin_sessions asess
  JOIN admin_users au ON asess.admin_id = au.id
  WHERE asess.session_token = token_input
    AND asess.expires_at > now()
    AND au.is_active = true;
END;
$$;

-- Function to logout admin (invalidate session)
CREATE OR REPLACE FUNCTION logout_admin(token_input text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM admin_sessions
  WHERE session_token = token_input;
  
  RETURN true;
END;
$$;

-- Create default super_admin account
-- Email: admin@medicshelp.com
-- Password: MedicsHelp2024!
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_users WHERE email = 'admin@medicshelp.com') THEN
    INSERT INTO admin_users (
      email,
      password_hash,
      role,
      permissions,
      is_active
    ) VALUES (
      'admin@medicshelp.com',
      crypt('MedicsHelp2024!', gen_salt('bf')),
      'super_admin',
      ARRAY['all'],
      true
    );
  END IF;
END $$;