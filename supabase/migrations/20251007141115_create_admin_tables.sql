/*
  # Create Admin Users and Sessions Tables

  1. New Tables
    - `admin_users` - Administrative users separate from regular profiles
      - `id` (uuid, primary key)
      - `email` (text, unique, not null) - Admin email
      - `password_hash` (text, not null) - Hashed password
      - `role` (text, not null) - Admin role type
      - `permissions` (text[]) - Array of permission strings
      - `is_active` (boolean) - Whether admin account is active
      - `last_login` (timestamptz) - Last login timestamp
      - `failed_login_attempts` (integer) - Failed login counter
      - `locked_until` (timestamptz) - Account lock expiration
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `admin_sessions` - Admin session management
      - `id` (uuid, primary key)
      - `admin_id` (uuid, foreign key to admin_users)
      - `session_token` (text, unique, not null) - Session token
      - `expires_at` (timestamptz, not null) - Session expiration
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for admin access only
    
  3. Indexes
    - Add indexes for email lookup
    - Add indexes for session token lookup
    - Add indexes for role-based queries
*/

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'admin',
  permissions text[] DEFAULT ARRAY[]::text[],
  is_active boolean DEFAULT true,
  last_login timestamptz,
  failed_login_attempts integer DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT admin_users_role_check CHECK (
    role IN (
      'super_admin',
      'platform_admin',
      'compliance_officer',
      'moderator',
      'analyst'
    )
  )
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_admin_users_email 
  ON admin_users(email);

CREATE INDEX IF NOT EXISTS idx_admin_users_role 
  ON admin_users(role);

CREATE POLICY "Admins can view all admin users"
  ON admin_users FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.id = auth.uid() AND au.is_active = true
    )
  );

CREATE POLICY "Super admins can manage admin users"
  ON admin_users FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.id = auth.uid() 
        AND au.role = 'super_admin' 
        AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.id = auth.uid() 
        AND au.role = 'super_admin' 
        AND au.is_active = true
    )
  );

-- Create admin_sessions table
CREATE TABLE IF NOT EXISTS admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  session_token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_admin_sessions_token 
  ON admin_sessions(session_token);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin_id 
  ON admin_sessions(admin_id);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at 
  ON admin_sessions(expires_at);

CREATE POLICY "Admins can view their own sessions"
  ON admin_sessions FOR SELECT
  TO authenticated
  USING (admin_id = auth.uid());

CREATE POLICY "Admins can create their own sessions"
  ON admin_sessions FOR INSERT
  TO authenticated
  WITH CHECK (admin_id = auth.uid());

CREATE POLICY "Admins can delete their own sessions"
  ON admin_sessions FOR DELETE
  TO authenticated
  USING (admin_id = auth.uid());