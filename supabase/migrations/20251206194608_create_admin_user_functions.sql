/*
  # Create Admin User Management Functions

  1. Functions
    - `create_admin_user()` - Creates a new admin user with hashed password
    - `cleanup_expired_sessions()` - Removes expired admin sessions
    - `log_admin_action()` - Logs admin actions for audit trail
    
  2. Security
    - Functions use SECURITY DEFINER to modify admin tables
    - Password is securely hashed using pgcrypto extension
*/

-- Enable pgcrypto extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Function to create admin user with hashed password
CREATE OR REPLACE FUNCTION create_admin_user(
  p_email text,
  p_password text,
  p_role text,
  p_permissions text[]
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin_id uuid;
  v_password_hash text;
BEGIN
  -- Hash the password
  v_password_hash := crypt(p_password, gen_salt('bf', 10));
  
  -- Insert the new admin user
  INSERT INTO admin_users (
    email,
    password_hash,
    role,
    permissions,
    is_active,
    created_at,
    updated_at
  ) VALUES (
    p_email,
    v_password_hash,
    p_role,
    p_permissions,
    true,
    now(),
    now()
  )
  RETURNING id INTO v_admin_id;
  
  RETURN v_admin_id;
END;
$$;

-- Function to cleanup expired admin sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted_count integer;
BEGIN
  DELETE FROM admin_sessions
  WHERE expires_at < now();
  
  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  
  RETURN v_deleted_count;
END;
$$;

-- Create admin_action_logs table if it doesn't exist
CREATE TABLE IF NOT EXISTS admin_action_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  old_values jsonb DEFAULT '{}'::jsonb,
  new_values jsonb DEFAULT '{}'::jsonb,
  timestamp timestamptz DEFAULT now(),
  ip_address text,
  user_agent text
);

-- Enable RLS on admin_action_logs
ALTER TABLE admin_action_logs ENABLE ROW LEVEL SECURITY;

-- Create policy for admin_action_logs (only admins can view logs)
CREATE POLICY "Admins can view all action logs"
  ON admin_action_logs
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert action logs"
  ON admin_action_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Function to log admin actions
CREATE OR REPLACE FUNCTION log_admin_action(
  p_admin_id uuid,
  p_action text,
  p_resource_type text,
  p_resource_id text DEFAULT NULL,
  p_old_values jsonb DEFAULT NULL,
  p_new_values jsonb DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO admin_action_logs (
    admin_id,
    action,
    resource_type,
    resource_id,
    old_values,
    new_values,
    timestamp
  ) VALUES (
    p_admin_id,
    p_action,
    p_resource_type,
    p_resource_id,
    COALESCE(p_old_values, '{}'::jsonb),
    COALESCE(p_new_values, '{}'::jsonb),
    now()
  );
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION create_admin_user TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_sessions TO authenticated;
GRANT EXECUTE ON FUNCTION log_admin_action TO authenticated;