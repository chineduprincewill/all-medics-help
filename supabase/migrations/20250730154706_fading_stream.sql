/*
  # Admin Authentication System

  1. New Tables
    - `admin_users`
      - `id` (uuid, primary key)
      - `email` (text, unique)
      - `password_hash` (text)
      - `role` (text)
      - `permissions` (text array)
      - `is_active` (boolean)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `admin_sessions`
      - `id` (uuid, primary key)
      - `admin_id` (uuid, foreign key)
      - `session_token` (text, unique)
      - `expires_at` (timestamp)
      - `created_at` (timestamp)

  2. Functions
    - `authenticate_admin` - Handles admin login authentication
    - `validate_admin_session` - Validates admin session tokens
    - `create_admin_user` - Creates new admin users with hashed passwords

  3. Security
    - Enable RLS on admin tables
    - Add policies for admin access only
    - Grant execute permissions on functions
*/

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'admin',
  permissions text[] DEFAULT ARRAY[]::text[],
  is_active boolean DEFAULT true,
  last_login timestamptz,
  failed_login_attempts integer DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT admin_users_role_check CHECK (role IN ('super_admin', 'platform_admin', 'compliance_officer', 'moderator', 'analyst'))
);

-- Create admin_sessions table
CREATE TABLE IF NOT EXISTS admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  session_token text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies (very restrictive - only for admin functions)
CREATE POLICY "Admin users access" ON admin_users FOR ALL TO authenticated USING (false);
CREATE POLICY "Admin sessions access" ON admin_sessions FOR ALL TO authenticated USING (false);

-- Function to create admin user with hashed password
CREATE OR REPLACE FUNCTION create_admin_user(
  email_input text,
  password_input text,
  role_input text DEFAULT 'admin',
  permissions_input text[] DEFAULT ARRAY[]::text[]
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_admin_id uuid;
  password_hash text;
BEGIN
  -- Hash the password
  password_hash := crypt(password_input, gen_salt('bf'));
  
  -- Insert new admin user
  INSERT INTO admin_users (email, password_hash, role, permissions)
  VALUES (email_input, password_hash, role_input, permissions_input)
  RETURNING id INTO new_admin_id;
  
  RETURN new_admin_id;
END;
$$;

-- Function to authenticate admin
CREATE OR REPLACE FUNCTION authenticate_admin(
  email_input text,
  password_input text
)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  session_token text,
  expires_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _admin_id uuid;
  _admin_role text;
  _permissions text[];
  _password_hash text;
  _is_active boolean;
  _failed_attempts integer;
  _locked_until timestamptz;
  _session_token text;
  _expires_at timestamptz;
BEGIN
  -- Find the admin user by email
  SELECT
    au.id,
    au.role,
    au.permissions,
    au.password_hash,
    au.is_active,
    au.failed_login_attempts,
    au.locked_until
  INTO
    _admin_id,
    _admin_role,
    _permissions,
    _password_hash,
    _is_active,
    _failed_attempts,
    _locked_until
  FROM admin_users au
  WHERE au.email = email_input;

  -- Check if admin exists
  IF _admin_id IS NULL THEN
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Check if account is active
  IF NOT _is_active THEN
    RAISE EXCEPTION 'Account is deactivated';
  END IF;

  -- Check if account is locked
  IF _locked_until IS NOT NULL AND _locked_until > now() THEN
    RAISE EXCEPTION 'Account is locked until %', _locked_until;
  END IF;

  -- Verify password
  IF NOT crypt(password_input, _password_hash) = _password_hash THEN
    -- Increment failed attempts
    UPDATE admin_users 
    SET 
      failed_login_attempts = failed_login_attempts + 1,
      locked_until = CASE 
        WHEN failed_login_attempts + 1 >= 5 THEN now() + interval '30 minutes'
        ELSE NULL
      END
    WHERE id = _admin_id;
    
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Reset failed attempts on successful login
  UPDATE admin_users 
  SET 
    failed_login_attempts = 0,
    locked_until = NULL,
    last_login = now()
  WHERE id = _admin_id;

  -- Generate session token
  _session_token := encode(gen_random_bytes(32), 'hex');
  _expires_at := now() + interval '8 hours';

  -- Clean up old sessions for this admin
  DELETE FROM admin_sessions 
  WHERE admin_id = _admin_id AND expires_at < now();

  -- Create new session
  INSERT INTO admin_sessions (admin_id, session_token, expires_at)
  VALUES (_admin_id, _session_token, _expires_at);

  -- Return session data
  RETURN QUERY
  SELECT
    _admin_id,
    _admin_role,
    _permissions,
    _session_token,
    _expires_at;
END;
$$;

-- Function to validate admin session
CREATE OR REPLACE FUNCTION validate_admin_session(session_token_input text)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  is_valid boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _admin_id uuid;
  _admin_role text;
  _permissions text[];
  _expires_at timestamptz;
  _is_active boolean;
BEGIN
  -- Find session and admin data
  SELECT
    s.admin_id,
    s.expires_at,
    u.role,
    u.permissions,
    u.is_active
  INTO
    _admin_id,
    _expires_at,
    _admin_role,
    _permissions,
    _is_active
  FROM admin_sessions s
  JOIN admin_users u ON u.id = s.admin_id
  WHERE s.session_token = session_token_input;

  -- Check if session exists and is valid
  IF _admin_id IS NULL OR _expires_at < now() OR NOT _is_active THEN
    -- Clean up expired session
    DELETE FROM admin_sessions WHERE session_token = session_token_input;
    
    RETURN QUERY
    SELECT NULL::uuid, NULL::text, NULL::text[], false;
    RETURN;
  END IF;

  -- Return valid session data
  RETURN QUERY
  SELECT _admin_id, _admin_role, _permissions, true;
END;
$$;

-- Function to get platform metrics
CREATE OR REPLACE FUNCTION get_platform_metrics(time_range text DEFAULT '24 hours')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result jsonb;
  start_time timestamptz;
BEGIN
  -- Calculate start time based on range
  start_time := CASE 
    WHEN time_range = '1 hour' THEN now() - interval '1 hour'
    WHEN time_range = '24 hours' THEN now() - interval '24 hours'
    WHEN time_range = '7 days' THEN now() - interval '7 days'
    WHEN time_range = '30 days' THEN now() - interval '30 days'
    ELSE now() - interval '24 hours'
  END;

  SELECT jsonb_build_object(
    'total_users', (SELECT count(*) FROM profiles),
    'active_users', (SELECT count(*) FROM profiles WHERE last_login > start_time),
    'new_users', (SELECT count(*) FROM profiles WHERE created_at > start_time),
    'total_appointments', (SELECT count(*) FROM appointments),
    'appointments_today', (SELECT count(*) FROM appointments WHERE date = current_date),
    'total_prescriptions', (SELECT count(*) FROM prescriptions),
    'active_prescriptions', (SELECT count(*) FROM prescriptions WHERE status = 'active'),
    'total_products', (SELECT count(*) FROM products),
    'published_products', (SELECT count(*) FROM products WHERE is_published = true),
    'user_distribution', (
      SELECT jsonb_object_agg(role, count)
      FROM (
        SELECT role, count(*) as count
        FROM profiles
        GROUP BY role
      ) t
    ),
    'verification_status', (
      SELECT jsonb_object_agg(verification_status, count)
      FROM (
        SELECT verification_status, count(*) as count
        FROM profiles
        GROUP BY verification_status
      ) t
    )
  ) INTO result;

  RETURN result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION authenticate_admin(text, text) TO anon;
GRANT EXECUTE ON FUNCTION authenticate_admin(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION validate_admin_session(text) TO anon;
GRANT EXECUTE ON FUNCTION validate_admin_session(text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_platform_metrics(text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_admin_user(text, text, text, text[]) TO authenticated;

-- Create default super admin user (CHANGE PASSWORD IMMEDIATELY!)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_users WHERE email = 'admin@medicshelp.com') THEN
    PERFORM create_admin_user(
      'admin@medicshelp.com',
      'admin123',
      'super_admin',
      ARRAY['user_management', 'system_settings', 'compliance', 'reports', 'communications', 'monitoring']
    );
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users(role);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin_id ON admin_sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);

-- Clean up expired sessions function
CREATE OR REPLACE FUNCTION cleanup_expired_admin_sessions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM admin_sessions WHERE expires_at < now();
END;
$$;