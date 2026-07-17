/*
  # Create Audit Logs System

  1. New Tables
    - `audit_logs`
      - `id` (uuid, primary key)
      - `action` (text)
      - `entity_type` (text)
      - `entity_id` (uuid)
      - `user_id` (uuid)
      - `user_role` (text)
      - `details` (jsonb)
      - `status` (text)
      - `timestamp` (timestamptz)

  2. Security
    - Enable RLS
    - Add policies for:
      - Regulators can view all logs
      - Admins can view all logs
      - Healthcare providers can view logs related to their actions
*/

CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  user_id uuid REFERENCES profiles(id) NOT NULL,
  user_role text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'pending',
  timestamp timestamptz DEFAULT now(),
  CONSTRAINT audit_logs_status_check CHECK (status IN ('pending', 'approved', 'flagged')),
  CONSTRAINT audit_logs_action_check CHECK (action IN ('create', 'update', 'delete', 'view'))
);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Regulators can view all logs
CREATE POLICY "Regulators can view all audit logs"
  ON audit_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'regulator'
    )
  );

-- Admins can view all logs
CREATE POLICY "Admins can view all audit logs"
  ON audit_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Healthcare providers can view their own logs
CREATE POLICY "Healthcare providers can view their own audit logs"
  ON audit_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
    AND user_id = auth.uid()
  );

-- Function to create audit log
CREATE OR REPLACE FUNCTION create_audit_log()
RETURNS trigger AS $$
DECLARE
  v_user_role text;
  v_details jsonb;
BEGIN
  -- Get user role
  SELECT role INTO v_user_role
  FROM profiles
  WHERE id = auth.uid();

  -- Create details JSON
  v_details = jsonb_build_object(
    'old_data', CASE WHEN TG_OP = 'DELETE' OR TG_OP = 'UPDATE' THEN row_to_json(OLD) ELSE null END,
    'new_data', CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN row_to_json(NEW) ELSE null END
  );

  -- Insert audit log
  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details
  ) VALUES (
    CASE 
      WHEN TG_OP = 'INSERT' THEN 'create'
      WHEN TG_OP = 'UPDATE' THEN 'update'
      WHEN TG_OP = 'DELETE' THEN 'delete'
    END,
    TG_TABLE_NAME,
    CASE 
      WHEN TG_OP = 'DELETE' THEN OLD.id
      ELSE NEW.id
    END,
    auth.uid(),
    v_user_role,
    v_details
  );

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add audit triggers to relevant tables
CREATE TRIGGER audit_medical_records
  AFTER INSERT OR UPDATE OR DELETE ON medical_records
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER audit_prescriptions
  AFTER INSERT OR UPDATE OR DELETE ON prescriptions
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER audit_appointments
  AFTER INSERT OR UPDATE OR DELETE ON appointments
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();