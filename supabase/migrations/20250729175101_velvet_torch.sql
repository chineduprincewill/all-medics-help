/*
  # Create HMO Subscriptions Management

  1. New Tables
    - `hmo_subscriptions`
      - `id` (uuid, primary key)
      - `customer_id` (uuid, foreign key to profiles)
      - `provider_id` (uuid, foreign key to profiles - healthcare providers)
      - `policy_number` (text)
      - `expiration_date` (date)
      - `subscription_status` (text with check constraint)
      - `is_primary` (boolean)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `verified_at` (timestamp, nullable)
      - `verified_by` (uuid, nullable, foreign key to profiles)

  2. Security
    - Enable RLS on `hmo_subscriptions` table
    - Add policies for customers to manage their own subscriptions
    - Add policies for healthcare providers to verify subscriptions
    - Add policies for admins to manage all subscriptions

  3. Triggers
    - Add trigger to create audit log entries
    - Add trigger to send notifications to healthcare providers
*/

CREATE TABLE IF NOT EXISTS hmo_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  policy_number text NOT NULL,
  expiration_date date NOT NULL,
  subscription_status text NOT NULL DEFAULT 'pending_verification',
  is_primary boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  verified_at timestamptz,
  verified_by uuid REFERENCES profiles(id),
  
  CONSTRAINT hmo_subscriptions_status_check 
    CHECK (subscription_status IN ('pending_verification', 'verified', 'rejected', 'expired')),
  CONSTRAINT hmo_subscriptions_expiration_check 
    CHECK (expiration_date > CURRENT_DATE),
  CONSTRAINT hmo_subscriptions_customer_provider_check 
    CHECK (customer_id != provider_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_customer_id ON hmo_subscriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_provider_id ON hmo_subscriptions(provider_id);
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_status ON hmo_subscriptions(subscription_status);
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_expiration ON hmo_subscriptions(expiration_date);

-- Enable RLS
ALTER TABLE hmo_subscriptions ENABLE ROW LEVEL SECURITY;

-- Policies for customers to manage their own subscriptions
CREATE POLICY "Customers can manage their own HMO subscriptions"
  ON hmo_subscriptions
  FOR ALL
  TO authenticated
  USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

-- Policies for healthcare providers to view and verify subscriptions
CREATE POLICY "Healthcare providers can view their HMO subscriptions"
  ON hmo_subscriptions
  FOR SELECT
  TO authenticated
  USING (
    provider_id = auth.uid() AND 
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'healthcare'
    )
  );

CREATE POLICY "Healthcare providers can verify HMO subscriptions"
  ON hmo_subscriptions
  FOR UPDATE
  TO authenticated
  USING (
    provider_id = auth.uid() AND 
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'healthcare'
    )
  )
  WITH CHECK (
    provider_id = auth.uid() AND 
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'healthcare'
    )
  );

-- Policies for admins
CREATE POLICY "Admins can manage all HMO subscriptions"
  ON hmo_subscriptions
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_hmo_subscription_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update timestamp
CREATE TRIGGER update_hmo_subscription_timestamp
  BEFORE UPDATE ON hmo_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_hmo_subscription_timestamp();

-- Function to create audit log for HMO subscription changes
CREATE OR REPLACE FUNCTION create_hmo_audit_log()
RETURNS TRIGGER AS $$
BEGIN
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
    'hmo_subscription',
    COALESCE(NEW.id, OLD.id),
    auth.uid(),
    (SELECT role FROM profiles WHERE id = auth.uid()),
    jsonb_build_object(
      'old', CASE WHEN TG_OP != 'INSERT' THEN row_to_json(OLD) ELSE NULL END,
      'new', CASE WHEN TG_OP != 'DELETE' THEN row_to_json(NEW) ELSE NULL END
    )
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for audit logging
CREATE TRIGGER audit_hmo_subscriptions
  AFTER INSERT OR UPDATE OR DELETE ON hmo_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION create_hmo_audit_log();

-- Function to send notification to healthcare provider when HMO subscription is created/updated
CREATE OR REPLACE FUNCTION notify_hmo_provider()
RETURNS TRIGGER AS $$
DECLARE
  customer_name text;
  provider_email text;
BEGIN
  -- Get customer name
  SELECT full_name INTO customer_name
  FROM profiles
  WHERE id = NEW.customer_id;
  
  -- Get provider email (this would be used for email notifications in a real system)
  SELECT professional_email INTO provider_email
  FROM profiles
  WHERE id = NEW.provider_id;
  
  -- In a real implementation, you would send an email or push notification here
  -- For now, we'll just log the event
  RAISE NOTICE 'HMO verification request sent to provider % for customer % with policy %', 
    NEW.provider_id, customer_name, NEW.policy_number;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to notify provider
CREATE TRIGGER notify_hmo_provider_trigger
  AFTER INSERT OR UPDATE ON hmo_subscriptions
  FOR EACH ROW
  WHEN (NEW.subscription_status = 'pending_verification')
  EXECUTE FUNCTION notify_hmo_provider();